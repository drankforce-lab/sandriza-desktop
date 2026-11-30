'use strict';
/* GÉNÉRÉ par tools/coeur-generer.js (tools/coeurs/chat.js) depuis livechat.js, data.js — NE PAS MODIFIER À LA MAIN. */
module.exports = function creer(env) {
const { localStorage, Staff, Toast, Lang, window, fetch, setTimeout, Date, Math, console } = env;
const _lsSetOrig = env.turso._lsSetOrig;
const TursoDB = (() => {
const { call, _reliableCall, setLocalOnly, refusLisible } = env.turso;
const _currentSessionToken = () => (env.turso.sessionToken && env.turso.sessionToken()) || null;
const configListRemove = async (key, id, extra) => {
    try { await _reliableCall('config_list_remove', Object.assign({ key, id }, extra || {}), 'liste : ' + key); _lastListError = ''; _lastListErrorData = null; return true; }
    catch (e) { _lastListError = String((e && e.message) || e || 'inconnu').slice(0, 200); _lastListErrorData = (e && e.data) || null; return false; }
  };
let _lastListError = '', _lastListErrorData = null;
const configListUpsert = async (key, item, position) => {
    try { await _reliableCall('config_list_upsert', { key, item, position: position || 'append' }, 'liste : ' + key); _lastListError = ''; return true; }
    catch (e) { _lastListError = (refusLisible(e) || String((e && e.message) || e || 'inconnu')).slice(0, 300); return false; }
  };
const marketing = async (action, params) => {
    try { const j = await call('mk', Object.assign({ action }, params || {})); return Object.assign({ ok: true }, j || {}); }
    catch (e) { return Object.assign({}, (e && e.data) || {}, { ok: false, status: (e && e.status) || 0, error: ((e && e.data && e.data.error) || (e && e.message) || 'echec') }); }
  };
const cfgVersion = async (key, lsKey, value) => {
    let prev = null; try { prev = JSON.parse(localStorage.getItem(lsKey) || 'null'); } catch (e) { prev = null; }
    const r = await marketing('cfg_cas', { key, prev, value });
    if (r.ok) { try { _lsSetOrig(lsKey, typeof value === 'string' ? value : JSON.stringify(value)); } catch (e) {} return { ok: true }; }
    if (r.status === 409 && r.error === 'config_stale') {
      try { if (r.actuel !== undefined) _lsSetOrig(lsKey, JSON.stringify(r.actuel)); } catch (e) {}
      return { stale: true, actuel: r.actuel };
    }
    return { ok: false, error: r.error };
  };
const syncPrivateList = (lsKey, tursoKey, list, position) => {
    const arr = Array.isArray(list) ? list : [];
    let prev = [];
    try { prev = JSON.parse(localStorage.getItem(lsKey) || '[]') || []; } catch {}
    const prevMap = {};
    (Array.isArray(prev) ? prev : []).forEach(x => { if (x && x.id) prevMap[x.id] = JSON.stringify(x); });
    setLocalOnly(lsKey, arr);
    const ecritures = [];
    const gardes = new Set();
    arr.forEach(x => {
      if (!x || !x.id) return;
      gardes.add(x.id);
      const before = prevMap[x.id];
      if (before === undefined || before !== JSON.stringify(x)) ecritures.push(configListUpsert(tursoKey, x, position));
    });
    Object.keys(prevMap).forEach(id => { if (!gardes.has(id)) ecritures.push(configListRemove(tursoKey, id)); });
    return Promise.all(ecritures).then(rs => rs.every(r => r !== false)).catch(() => false);
  };
return Object.assign({}, env.turso, { setLocalOnly, marketing, syncPrivateList, cfgVersion });
})();
const DB = env.db;
const _logEchec = (quoi) => (e) => {
  try { console.error('[échec] ' + quoi + ' : ' + ((e && e.message) || e)); } catch (x) {}
};
const LiveChat = (() => {
const _render = env._render;
const init = env.init;
const KEY_CFG  = 'elg_chat_cfg';
const KEY_SESS = 'elg_chat_sessions';
const getCfg = () => {
    try {
      const _enDef = typeof Lang !== 'undefined' && Lang.isEN();
      const DEFAULT_AGENTS = [
        { name:'Sophie',    photo:'', enabled:true },
        { name:'Julie',     photo:'', enabled:true },
        { name:'Marie',     photo:'', enabled:true },
        { name:'Camille',   photo:'', enabled:true },
        { name:'Charlotte', photo:'', enabled:true },
        { name:'Nicolas',   photo:'', enabled:true },
      ];
      const base = Object.assign({
        enabled: false, online: false,
        agentName: 'Support',
        greeting: "Bonjour ! Mon nom est {{AGENT}}, comment puis-je vous aider aujourd'hui ?",
        greetingEN: "Hello! My name is {{AGENT}}, how can I help you today?",
        offlineMsg: _enDef
          ? 'We are currently offline. Leave us your contact details and we will get back to you as soon as possible.'
          : 'Nous sommes présentement hors ligne. Laissez-nous vos coordonnées et nous vous contacterons dans les plus brefs délais.',
        color: '#C49A6C', notifEmail: '',
        agents: DEFAULT_AGENTS,
      }, JSON.parse(localStorage.getItem(KEY_CFG)||'null') || {});
      if (!base.agents || !base.agents.length) base.agents = DEFAULT_AGENTS;
      if (base.rotateNames) {
        const activeAgents = base.agents.filter(a => a.enabled !== false);
        if (activeAgents.length) {
          try {
            const slot = JSON.parse(localStorage.getItem('elg_chat_name_slot')||'null');
            if (slot && (Date.now() - slot.ts) < 7200000 && activeAgents.some(a => a.name === slot.name)) {
              base.agentName = slot.name;
              base.agentAvatar = slot.photo || base.agentAvatar || '';
            } else {
              const idx = Math.floor(Date.now() / 7200000) % activeAgents.length;
              const agent = activeAgents[idx];
              localStorage.setItem('elg_chat_name_slot', JSON.stringify({name: agent.name, photo: agent.photo||'', ts: Date.now()}));
              base.agentName = agent.name;
              base.agentAvatar = agent.photo || base.agentAvatar || '';
            }
          } catch {}
        }
      }
      return base;
    } catch { return { enabled: false }; }
  };
const CHAT_HEURES        = 24;
const CHAT_ATTENTE_JOURS = 30;
const _encoreConservable = (s) => {
    const ne = new Date(s && s.createdAt).getTime();
    if (!ne) return false;
    const age = Date.now() - ne;
    if (age <= CHAT_HEURES * 3600000) return true;
    const attend = (typeof _aBesoinDeNous === 'function') ? _aBesoinDeNous(s) : false;
    return attend && age <= CHAT_ATTENTE_JOURS * 86400000;
  };
const getSessions = () => { try { const all=JSON.parse(localStorage.getItem(KEY_SESS)||'[]'); return all.filter(_encoreConservable); } catch { return []; } };
const _sessionsBrutes = () => { try { return JSON.parse(localStorage.getItem(KEY_SESS)||'[]'); } catch { return []; } };
const putSessions = (s) => {
    try {
      const brutes = _sessionsBrutes();
      const vivantes = brutes.filter(_encoreConservable);
      if (vivantes.length !== brutes.length) TursoDB.setLocalOnly(KEY_SESS, vivantes);
    } catch (e) {}
    return TursoDB.syncPrivateList(KEY_SESS, 'chat_sessions', s.filter(_encoreConservable));
  };
let _panelOpen       = false;
let _curSid          = null;
const _GROQ_DEFAULT = 'openai/gpt-oss-120b';
const _groqModel = (m) => m || _GROQ_DEFAULT;
const KEY_RATINGS = 'elg_chat_ratings';
const _getRatings = () => { try { return JSON.parse(localStorage.getItem(KEY_RATINGS)||'[]'); } catch { return []; } };
const _putRatings = r => TursoDB.syncPrivateList(KEY_RATINGS, 'chat_ratings', r);
const _AUTO_LEGS = ['Etes-vous toujours la', 'Are you still there',
    "Merci d'avoir contacte le support", 'Merci d’avoir contacte le support',
    'Thank you for contacting SANDRIZA'];
const _sansAccent = (t) => {
    try { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
    catch (e) { return String(t || ''); }
  };
const _estAuto = (m, i) => {
    if (!m || m.sender !== 'agent') return false;
    if (m.auto) return true;
    if (i === 0) return true;
    const t = _sansAccent(m.text);
    return _AUTO_LEGS.some((d) => t.indexOf(_sansAccent(d)) === 0);
  };
const _aRepondu = (s) => {
    const m = s.messages || [];
    let q = -1;
    for (let k = m.length - 1; k >= 0; k--) if (m[k].sender === 'visitor') { q = k; break; }
    if (q < 0) return true;                       // aucune question : rien a repondre
    for (let k = q + 1; k < m.length; k++) if (m[k].sender === 'agent' && !_estAuto(m[k], k)) return true;
    return false;
  };
const _humainDedans = (s) => (s.messages || []).some((m, i) => m.sender === 'agent' && !m.aiGenerated && !_estAuto(m, i));
const _aBesoinDeNous = (s) => {
    if (!s) return false;
    if (s.offline) return true;                   // une demande hors ligne attend toujours quelqu'un
    if (!(s.messages || []).length) return false; // une coquille vide n'attend personne
    if (_humainDedans(s)) return true;
    return !_aRepondu(s);
  };
const SILENCE_MS = 30 * 60 * 1000;
const _archiverAppreciation = (s, ratings) => {
    if (!s || s.satisfaction?.score === undefined) return false;
    const dedans = ratings || _getRatings();
    const cle    = 'r_' + s.id;
    if (dedans.some((r) => r.id === cle)) return false;
    dedans.push({
      id:      cle,
      name:    s.visitorName || 'Visiteur',
      score:   s.satisfaction.score,
      comment: s.satisfaction.comment || '',
      ts:      s.satisfaction.ts || s.createdAt
    });
    if (!ratings) _putRatings(dedans);
    return true;
  };
const _purgeAiChats = () => {
    const sessions = getSessions();
    const ratings  = _getRatings();
    const toKeep   = [];
    let purged     = 0;
    sessions.forEach((s) => {
      /* ⚠ LES COQUILLES DÉJÀ ENREGISTRÉES. Celles que l'ancien `newSession` a
         laissées derrière lui n'ont AUCUN message : elles ne disent rien,
         n'attendent rien, et gonflaient le compteur « en attente ». Elles
         partent, quel que soit leur état — en gardant leur appréciation. */
      if (!s.offline && !(s.messages || []).length) {
        purged++; _archiverAppreciation(s, ratings); return;
      }
      /* Une demande HORS LIGNE reste : personne ne lui a encore parlé, et sa
         valeur est le contact du client, pas le message. */
      if (s.offline) { toKeep.push(s); return; }
      // Fermée — à la main dans la fenêtre Chat, ou par le robot en partant.
      if (s.status === 'closed') { purged++; _archiverAppreciation(s, ratings); return; }
      /* ELLE ATTEND QUELQU'UN : sans réponse, ou un humain dedans. On garde. */
      if (_aBesoinDeNous(s)) { toKeep.push(s); return; }
      /* ⚠⚠ RÉPONDUE, MAIS PEUT-ÊTRE ENCORE EN COURS — ET C'EST LE BANC QUI L'A
         DIT. Le robot vient de répondre, la cliente lit, elle va reécrire : la
         conversation n'a AUCUN état qui dise « elle est finie » tant que le
         visiteur n'est pas parti (il peut aussi fermer son onglet, et alors
         personne ne la ferme jamais). La supprimer sous ses yeux couperait le fil
         en cours. On attend donc que le SILENCE se soit installé.
         Trente minutes : la séquence d'inactivité du widget conclut en 45
         secondes, donc une demi-heure de silence ne peut plus être une
         conversation vivante. */
      const mut = new Date(s.lastMessageAt || s.createdAt).getTime();
      if (!(Date.now() - mut > SILENCE_MS)) { toKeep.push(s); return; }
      purged++;
      _archiverAppreciation(s, ratings);
    });
    /* ⚠⚠ ON ÉCRIT AUSSI QUAND LE TEMPS SEUL A FAIT LE MÉNAGE. `purged` ne compte
       que ce que les RÈGLES ci-dessus ont retiré. Une conversation simplement
       périmée n'y figure pas : elle a déjà été écartée par `getSessions`, donc
       elle ne passe même pas dans la boucle. Avec le seul `if (purged > 0)`,
       elle restait en base — nom, courriel, téléphone — jusqu'au jour où une
       AUTRE conversation devenait purgeable. Comparer au stockage BRUT est la
       seule façon de s'en apercevoir, et c'est ce qui rend la suppression
       déterministe au lieu de dépendre du voisinage. */
    const perimees = _sessionsBrutes().length - sessions.length;
    if (purged > 0 || perimees > 0) { putSessions(toKeep); _putRatings(ratings); }
    return purged;
  };
const getSatisfactionStats = () => {
    const sessions  = getSessions();
    const archived  = _getRatings();
    // Satisfaction depuis les sessions actives
    const sessRated = sessions.filter(s => s.satisfaction?.score !== undefined).map(s => ({
      name: s.visitorName, score: s.satisfaction.score,
      comment: s.satisfaction.comment||'', ts: s.satisfaction.ts
    }));
    // + satisfaction archivée (sessions IA purgées)
    const allRated  = [...sessRated, ...archived];
    const satisfied = allRated.filter(r => r.score === true);
    return {
      total:       sessions.length,
      rated:       allRated.length,
      satisfied:   satisfied.length,
      unsatisfied: allRated.length - satisfied.length,
      rate:        allRated.length ? Math.round(satisfied.length / allRated.length * 100) : null,
      comments:    allRated.filter(r => r.comment)
    };
  };
const _STATUS = {
    pending: ['En attente','rgba(245,124,0,.15)','#e65100'],
    open:    ['Ouvert',   'rgba(76,175,80,.15)', '#2e7d32'],
    closed:  ['Fermé',  'rgba(107,114,128,.12)','#555']
  };
const _chatDonnees = () => {
    try { _purgeAiChats(); } catch (e) {}
    const _can = (p) => (typeof Staff === 'undefined') || Staff.can(p);
    const sessions = getSessions();
    const sat = getSatisfactionStats();
    return {
      peutModifier: _can('chat:edit'),
      enAttente: sessions.filter((s) => s.status === 'pending').length,
      horsLigne: sessions.filter((s) => s.offline).length,
      satisfaction: sat,
      conversations: sessions.map((s) => {
        const st = _STATUS[s.status] || _STATUS.closed;
        const d0 = new Date(s.createdAt);
        const p2 = (n) => String(n).padStart(2, '0');
        return {
          id: s.id,
          nom: s.visitorName || 'Visiteur',
          courriel: s.visitorEmail || '',
          telephone: (s.preferredContact === 'phone' && s.visitorPhone) ? s.visitorPhone : '',
          statut: s.status || 'closed', statutLibelle: st[0],
          horsLigne: !!s.offline,
          nbMessages: (s.messages || []).length,
          date: d0.toLocaleDateString('fr-CA',
            { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
          /* ⚠⚠ LA MÊME DATE, MAIS TRIABLE — pour l'export de la fenêtre native
             (#148, 2026-09-24). `date` est mise en forme POUR L'ŒIL (« 7 sept.,
             14:30 ») : dans un tableur, ça se classe par ordre alphabétique de
             mois, donc « avr. » avant « janv. ». Un fichier de file d'attente
             qu'on ne peut pas trier par date ne sert à rien.
             ⚠ EN HEURE LOCALE, comme `date`, et fabriquée à côté d'elle À PARTIR
             DU MÊME `Date` : une version UTC aurait affiché un jour différent
             du soir au matin, et on aurait cru à une erreur de saisie.
             ⚠ Elle s'AJOUTE : `date` ne bouge pas, l'écran web ne voit rien. */
          dateTri: isNaN(d0.getTime()) ? ''
            : `${d0.getFullYear()}-${p2(d0.getMonth() + 1)}-${p2(d0.getDate())} `
              + `${p2(d0.getHours())}:${p2(d0.getMinutes())}`,
        };
      }),
    };
  };
const _chatMiroir = (liste) => {
    try {
      const m = _sessionsBrutes(); const parId = {}; m.forEach((x, i) => { parId[x.id] = i; });
      (liste || []).forEach((c) => { if (!c || !c.id) return; if (c.id in parId) m[parId[c.id]] = c; else m.push(c); });
      TursoDB.setLocalOnly(KEY_SESS, m);
    } catch (e) {}
  };
const _chatLigne = (s) => {
    const st = _STATUS[s.status] || _STATUS.closed;
    const d0 = new Date(s.createdAt); const p2 = (n) => String(n).padStart(2, '0');
    return { id: s.id, nom: s.visitorName || 'Visiteur', courriel: s.visitorEmail || '',
      telephone: (s.preferredContact === 'phone' && s.visitorPhone) ? s.visitorPhone : '',
      statut: s.status || 'closed', statutLibelle: st[0], horsLigne: !!s.offline, nbMessages: (s.messages || []).length,
      priseePar: s.assignedTo || '',
      date: d0.toLocaleDateString('fr-CA', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
      dateTri: isNaN(d0.getTime()) ? '' : `${d0.getFullYear()}-${p2(d0.getMonth() + 1)}-${p2(d0.getDate())} ${p2(d0.getHours())}:${p2(d0.getMinutes())}` };
  };
const _chatDonneesServeur = async (o) => {
    o = o || {};
    const r = await TursoDB.marketing('chat_liste', { page: o.page || 0, taille: o.taille || 200, filtre: o.filtre || '', q: o.q || '' });
    if (!r || !r.ok) return null;
    const convs = (r.conversations || []).filter(_encoreConservable);
    _chatMiroir(convs);
    const _can = (p) => (typeof Staff === 'undefined') || Staff.can(p);
    return { peutModifier: _can('chat:edit'), enAttente: r.enAttente || 0, horsLigne: convs.filter((s) => s.offline).length,
      satisfaction: getSatisfactionStats(), total: r.total || 0, page: r.page || 0, taille: r.taille || 200,
      // (2026-10-21) La conservation, ANNONCÉE : la règle publiée et le dernier passage du serveur.
      conservation: (r.conservation && r.conservation.texte) || '', conservationDernier: (r.conservation && r.conservation.dernierPassage) || null,
      conversations: convs.map(_chatLigne) };
  };
const _chatLireServeur = async (id) => {
    const r = await TursoDB.marketing('chat_lire', { id: String(id || '') });
    if (!r || !r.ok || !r.conversation) return _chatLire(id);
    _chatMiroir([r.conversation]);
    return _chatLire(id);
  };
const _chatLire = (id) => {
    const s = getSessions().find((x) => x.id === String(id || ''));
    if (!s) return null;
    return {
      id: s.id,
      nom: s.visitorName || 'Visiteur',
      courriel: s.visitorEmail || '',
      telephone: s.visitorPhone || '',
      contactVoulu: s.preferredContact || '',
      /* Le LIBELLÉ aussi, comme la liste (2026-10-16) : sans lui, la fenêtre native
         affichait le code brut — « pending » — en tête de la conversation ouverte. */
      statut: s.status || 'closed', statutLibelle: (_STATUS[s.status] || _STATUS.closed)[0],
      horsLigne: !!s.offline,
      priseePar: s.assignedTo || '',
      ouverte: new Date(s.createdAt).toLocaleString('fr-CA'),
      messages: (s.messages || []).map((m) => ({
        texte: m.text || '',
        qui: m.sender || 'visitor',
        heure: m.ts ? new Date(m.ts).toLocaleTimeString('fr-CA', { hour: '2-digit', minute: '2-digit' }) : '',
      })),
    };
  };
const _chatRepondreCoeur = async (id, texte) => {
    if (typeof Staff !== 'undefined' && !Staff.can('chat:edit')) return { ok: false, motif: 'droit' };
    const txt = String(texte || '').trim();
    if (!txt) return { ok: false, motif: 'vide' };
    // (2026-10-19, lot M) L'état du SERVEUR d'abord : une conversation fermée ailleurs ne se rouvre pas en
    // y répondant depuis une copie qui la croyait ouverte.
    const vu = (getSessions().find((x) => x.id === String(id || '')) || {}).status;
    try { const r0 = await TursoDB.marketing('chat_lire', { id: String(id || '') }); if (r0 && r0.ok && r0.conversation) _chatMiroir([r0.conversation]); } catch (e) {}
    const sessions = getSessions();
    const s = sessions.find((x) => x.id === String(id || ''));
    if (!s) return { ok: false, motif: 'introuvable' };
    if (s.status === 'closed' && vu !== 'closed') return { ok: false, motif: 'conversation_fermee', detail: 'Cette conversation a été fermée depuis un autre poste.' };
    // « Prise par » : la première personne qui répond la prend (sans empêcher une collègue de répondre).
    try { const moi = (typeof Staff !== 'undefined' && Staff.getCurrentStaff) ? Staff.getCurrentStaff() : null;
      if (!s.assignedTo) TursoDB.marketing('chat_prendre', { id: s.id, nom: moi ? ((moi.firstName || '') + ' ' + (moi.lastName || '')).trim() : '' }); } catch (e) {}
    s.messages = s.messages || [];
    s.messages.push({ id: 'm' + Date.now(), text: txt, sender: 'agent', ts: new Date().toISOString() });
    s.lastMessageAt = new Date().toISOString();
    s.status = 'open';
    // (2026-10-25, audit) Le verdict du serveur, ATTENDU : « réponse envoyée » ne s'annonce plus sur un refus.
    const _v = await putSessions(sessions);
    if (_v === false) return { ok: false, motif: 'nuage', detail: 'Le serveur n’a pas pris la réponse : elle n’a pas été envoyée.' };
    // Le panneau du site, s'il est ouvert sur cette conversation, se rafraîchit.
    try { if (_curSid === s.id && _panelOpen) _render(); } catch (e) {}
    return { ok: true, nom: s.visitorName || 'Visiteur' };
  };
const _chatStatutCoeur = async (id, statut) => {
    if (typeof Staff !== 'undefined' && !Staff.can('chat:edit')) return { ok: false, motif: 'droit' };
    const ok = ['pending', 'open', 'closed'].indexOf(statut) >= 0;
    if (!ok) return { ok: false, motif: 'statut' };
    const sessions = getSessions();
    const s = sessions.find((x) => x.id === String(id || ''));
    if (!s) return { ok: false, motif: 'introuvable' };
    const v = await TursoDB.marketing('chat_statut', { id: s.id, statut, attendu: s.status || '' });
    if (!v.ok) {
      if (v.error === 'conversation_fermee') { s.status = 'closed'; TursoDB.setLocalOnly(KEY_SESS, sessions); return { ok: false, motif: 'conversation_fermee', detail: 'Cette conversation a été fermée depuis un autre poste.' }; }
      return { ok: false, motif: 'echec', detail: String(v.error || '') };
    }
    s.status = statut;
    TursoDB.setLocalOnly(KEY_SESS, sessions);
    return { ok: true, statut, nom: s.visitorName || 'Visiteur' };
  };
const _chatSupprimerCoeur = (id) => {
    if (typeof Staff !== 'undefined' && !Staff.can('chat:edit')) return { ok: false, motif: 'droit' };
    const s = getSessions().find((x) => x.id === String(id || ''));
    if (!s) return { ok: false, motif: 'introuvable' };
    putSessions(getSessions().filter((x) => x.id !== s.id));
    return { ok: true, nom: s.visitorName || 'Visiteur' };
  };
const _cfgBrute = () => { try { return JSON.parse(localStorage.getItem(KEY_CFG) || 'null') || {}; } catch { return {}; } };
const _chatCfgDonnees = () => {
    const _can  = (p) => (typeof Staff === 'undefined') || Staff.can(p);
    const brute = _cfgBrute();
    const cfg   = getCfg();
    const ai    = cfg.ai || {};
    let groq = ''; try { groq = localStorage.getItem('elg_gemini_key') || ''; } catch (e) { groq = ''; }
    return {
      peutEcrire:   _can('chat:edit'),
      actif:        !!cfg.enabled,
      enLigne:      !!cfg.online,
      rotation:     !!cfg.rotateNames,
      nomAgent:     String(brute.agentName || 'Support'),
      nomAffiche:   String(cfg.agentName   || 'Support'),
      photoAgent:   String(brute.agentAvatar || ''),
      courrielAvis: String(brute.notifEmail  || ''),
      accueil:      String(brute.greeting    != null ? brute.greeting    : (cfg.greeting    || '')),
      accueilEN:    String(brute.greetingEN  != null ? brute.greetingEN  : (cfg.greetingEN  || '')),
      horsLigne:    String(brute.offlineMsg  != null ? brute.offlineMsg  : (cfg.offlineMsg  || '')),
      horsLigneEN:  String(brute.offlineMsgEN || ''),
      agents: (cfg.agents || []).map((a) => ({
        nom: String((a && a.name) || ''), photo: String((a && a.photo) || ''),
        actif: !(a && a.enabled === false),
      })),
      ia: {
        active:      !!ai.enabled,
        produits:    ai.inclProducts    !== false,
        collections: ai.inclCollections !== false,
        faq:         ai.inclFaq         !== false,
        retours:     ai.inclReturns     !== false,
        expedition:  ai.inclShipping    !== false,
        promotions:  ai.inclPromos      !== false,
        regles:      String(ai.rules       || ''),
        transfert:   String(ai.fallbackMsg || ''),
      },
      groqPosee:  !!groq,
      groqModele: _groqModel(ai.model),
    };
  };
const _cfgEcrireV = async (cfg) => {
    let v = null;
    try { v = await TursoDB.cfgVersion('chat_cfg', KEY_CFG, cfg); } catch (e) { v = { ok: false }; }
    if (v && v.ok) return null;
    return v && v.stale ? { ok: false, motif: 'perime', detail: 'La configuration du clavardage a été modifiée depuis un autre poste : rien n’a été écrit.' }
      : { ok: false, motif: 'nuage', detail: String((v && v.error) || '') };
  };
const _chatCfgEcrireCoeur = async (patch) => {
    if (typeof Staff !== 'undefined' && !Staff.can('chat:edit')) return { ok: false, motif: 'droit' };
    const d   = (patch && typeof patch === 'object') ? patch : {};
    const cfg = _cfgBrute();
    /* ⚠ BORNES (2026-10-16) : mêmes chiffres que les maxlength de la fenêtre — à changer DES DEUX CÔTÉS. */
    if ('actif'        in d) cfg.enabled      = !!d.actif;
    if ('enLigne'      in d) cfg.online       = !!d.enLigne;
    if ('rotation'     in d) cfg.rotateNames  = !!d.rotation;
    if ('nomAgent'     in d) cfg.agentName    = String(d.nomAgent   || '').trim().slice(0, 40) || 'Support';
    if ('photoAgent'   in d) cfg.agentAvatar  = String(d.photoAgent || '').trim().slice(0, 500);
    if ('courrielAvis' in d) {
      const m = String(d.courrielAvis || '').trim().slice(0, 120);
      // Vide est permis (personne n'est prévenu) ; mal écrit ne l'est pas — un
      // avis hors ligne qui part dans le vide ne se remarque jamais.
      if (m && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(m)) return { ok: false, motif: 'courriel' };
      cfg.notifEmail = m;
    }
    if ('accueil'     in d) cfg.greeting      = String(d.accueil     || '').slice(0, 300);
    if ('accueilEN'   in d) cfg.greetingEN    = String(d.accueilEN   || '').slice(0, 300);
    if ('horsLigne'   in d) cfg.offlineMsg    = String(d.horsLigne   || '').slice(0, 600);
    if ('horsLigneEN' in d) cfg.offlineMsgEN  = String(d.horsLigneEN || '').slice(0, 600);
    if (Array.isArray(d.agents)) {
      const liste = d.agents
        .map((a) => ({ name:  String((a && a.nom)   || '').trim().slice(0, 40),
                       photo: String((a && a.photo) || '').trim().slice(0, 500),
                       enabled: !(a && a.actif === false) }))
        .filter((a) => a.name);
      if (!liste.length) return { ok: false, motif: 'agents' };
      /* Une photo qui ne sert plus quitte AUSSI le nuage : un objet mort dans
         R2 se paie tous les mois et personne ne va le chercher à la main. */
      const gardees = new Set(liste.map((a) => a.photo).filter(Boolean));
      (cfg.agents || []).forEach((a) => {
        if (a && a.photo && !gardees.has(a.photo)
            && typeof TursoDB !== 'undefined' && TursoDB.deleteObject) TursoDB.deleteObject(a.photo).catch(() => {});
      });
      cfg.agents = liste;
    }
    // Rotation coupée : le créneau mémorisé n'a plus de sens, et le garder
    // ferait réapparaître le nom tournant au prochain chargement.
    if (!cfg.rotateNames) { try { localStorage.removeItem('elg_chat_name_slot'); } catch (e) {} }
    const refus = await _cfgEcrireV(cfg); if (refus) return refus;
    try { init(); } catch (e) {}
    return { ok: true, ..._chatCfgDonnees() };
  };
const _chatIaEcrireCoeur = async (patch) => {
    if (typeof Staff !== 'undefined' && !Staff.can('chat:edit')) return { ok: false, motif: 'droit' };
    const d   = (patch && typeof patch === 'object') ? patch : {};
    const cfg = _cfgBrute();
    const ai  = cfg.ai = cfg.ai || {};
    /* ⚠ BORNES (2026-10-16) : mêmes chiffres que les maxlength de la fenêtre — à changer DES DEUX CÔTÉS. */
    if ('active'      in d) ai.enabled         = !!d.active;
    if ('produits'    in d) ai.inclProducts    = !!d.produits;
    if ('collections' in d) ai.inclCollections = !!d.collections;
    if ('faq'         in d) ai.inclFaq         = !!d.faq;
    if ('retours'     in d) ai.inclReturns     = !!d.retours;
    if ('expedition'  in d) ai.inclShipping    = !!d.expedition;
    if ('promotions'  in d) ai.inclPromos      = !!d.promotions;
    if ('regles'      in d) ai.rules           = String(d.regles    || '').slice(0, 4000);
    if ('transfert'   in d) ai.fallbackMsg     = String(d.transfert || '').trim().slice(0, 300);
    const refusIa = await _cfgEcrireV(cfg); if (refusIa) return refusIa;
    return { ok: true, ..._chatCfgDonnees() };
  };
const _chatPhotoCoeur = async (donnee) => {
    if (typeof Staff !== 'undefined' && !Staff.can('chat:edit')) return { ok: false, motif: 'droit' };
    const s = String(donnee || '');
    if (!/^data:image\//.test(s))  return { ok: false, motif: 'invalide' };
    if (s.length > 1200000)        return { ok: false, motif: 'trop_gros' };
    if (typeof TursoDB === 'undefined' || !TursoDB.uploadObjectIfDataUrl) return { ok: false, motif: 'indisponible' };
    let url = '';
    try { url = await TursoDB.uploadObjectIfDataUrl(s, 'divers'); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
    // Un repli silencieux sur l'image en clair remplirait la configuration de
    // plusieurs centaines de kilo-octets de base64, poussés dans Turso.
    if (!url || /^data:/.test(url)) return { ok: false, motif: 'echec' };
    return { ok: true, url };
  };
return { _chatDonneesServeur, _chatDonnees, _chatLireServeur, _chatLire, _chatRepondreCoeur, _chatStatutCoeur, _chatSupprimerCoeur, _chatCfgDonnees, _chatCfgEcrireCoeur, _chatIaEcrireCoeur, _chatPhotoCoeur };
})();
return { LiveChat, TursoDB, DB, Staff: (typeof Staff !== "undefined" ? Staff : env.Staff), __droits: ["chat:edit","collections","promotions"] };
};
