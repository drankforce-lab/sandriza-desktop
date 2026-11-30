'use strict';
/* GÉNÉRÉ par tools/fidelisation-generer.js depuis loyalty.js, ambassadrices.js, parrainage.js, paliers.js et data.js — NE PAS MODIFIER À LA MAIN. */
module.exports = function creer(env) {
const { localStorage, Staff, Lang, Date, Math, console } = env;
const TursoDB = (() => {
const { call, _reliableCall, setLocalOnly, refusLisible } = env.turso;
const setConfig = (key, value) => _reliableCall('set_config', { key, value }, 'configuration : ' + key);
const configListRemove = async (key, id, extra) => {
    try { await _reliableCall('config_list_remove', Object.assign({ key, id }, extra || {}), 'liste : ' + key); _lastListError = ''; _lastListErrorData = null; return true; }
    catch (e) { _lastListError = String((e && e.message) || e || 'inconnu').slice(0, 200); _lastListErrorData = (e && e.data) || null; return false; }
  };
let _lastListError = '', _lastListErrorData = null;
const lastListError = () => _lastListError;
const configListUpsert = async (key, item, position) => {
    try { await _reliableCall('config_list_upsert', { key, item, position: position || 'append' }, 'liste : ' + key); _lastListError = ''; return true; }
    catch (e) { _lastListError = (refusLisible(e) || String((e && e.message) || e || 'inconnu')).slice(0, 300); return false; }
  };
const ambassadricesBilan    = (mode) => call('ambassadrices_bilan', { mode: mode === 'verser' ? 'verser' : 'etat' });
const ambassadricesAdmin    = (mode, saisie) => call('ambassadrices_admin', { mode: String(mode || ''), saisie: saisie || {} });
const parrainageAdmin   = (mode) => call('parrainage_admin', { mode: mode === 'verser' ? 'verser' : 'etat' });
const palierEtat        = () => call('palier_etat', {});
const anticipesLire     = () => call('anticipes_lire', {});
const pointsAjuster   = (userId, delta, motif, orderId) => call('points_ajuster', { userId, delta, motif, orderId: orderId || '',
    opId: 'aj_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10) });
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
return Object.assign({}, env.turso, { setLocalOnly, syncPrivateList, setConfig, pointsAjuster, ambassadricesBilan, ambassadricesAdmin, parrainageAdmin, palierEtat, anticipesLire, lastListError, configListUpsert, configListRemove });
})();
const DB = env.db;
const Loyalty = (() => {
const KEYS = { surveys:'elg_surveys', responses:'elg_survey_responses', invites:'elg_survey_invites' };
let _seq = parseInt(localStorage.getItem('elg_loy_seq')||'0');
const nid = (pre) => { _seq++; localStorage.setItem('elg_loy_seq',String(_seq)); return `${pre}_${String(_seq).padStart(4,'0')}_${Math.random().toString(36).slice(2, 8)}`; };
const getSurveys   = () => { try { return JSON.parse(localStorage.getItem(KEYS.surveys))||[];   } catch { return []; } };
const getResponses = () => { try { return JSON.parse(localStorage.getItem(KEYS.responses))||[]; } catch { return []; } };
const getInvites   = () => { try { return JSON.parse(localStorage.getItem(KEYS.invites))||[];   } catch { return []; } };
const putSurveys   = v => localStorage.setItem(KEYS.surveys,   JSON.stringify(v));
const putResponses = v => TursoDB.syncPrivateList(KEYS.responses, 'survey_responses', v);
const putInvites   = v => TursoDB.syncPrivateList(KEYS.invites,   'survey_invites',   v);
const nowISO = () => new Date().toISOString();
const _getSurveyNotifyEmail = () => (localStorage.getItem('elg_survey_notify_email') || '').trim();
const TRIGGER_LABELS = { confirmed:'Confirmation commande', delivered:'Livraison (statut livré)' };
const _sondageLire = (id) => {
    const s = getSurveys().find((x) => x.id === String(id || ''));
    if (!s) return null;
    return {
      id: s.id, nom: s.name || '', declencheur: s.trigger || 'delivered',
      intro: s.emailIntro || '', actif: s.active !== false,
      questions: (s.questions || []).map((q) => ({
        id: q.id, type: q.type || 'rating', libelle: q.label || '',
        obligatoire: q.required !== false, options: (q.options || []).slice(),
      })),
      recompense: {
        active: !!(s.reward && s.reward.enabled),
        type: (s.reward && s.reward.type) || 'percent',
        valeur: Number((s.reward && s.reward.value) || 10),
        jours: Number((s.reward && s.reward.expiryDays) || 30),
        message: (s.reward && s.reward.message) || '',
      },
    };
  };
const _sondageFormDonnees = (id) => {
    const _can = (p) => (typeof Staff === 'undefined') || Staff.can(p);
    return {
      peutEcrire: _can('loyalty:edit'),
      declencheurs: Object.keys(TRIGGER_LABELS).map((k) => ({ v: k, l: TRIGGER_LABELS[k] })),
      typesQuestion: [
        { v: 'rating', l: 'Note sur 5 étoiles' },
        { v: 'text', l: 'Réponse libre' },
        { v: 'choice', l: 'Choix parmi une liste' },
      ],
      typesRecompense: [
        { v: 'percent', l: 'Pourcentage de rabais' },
        { v: 'fixed', l: 'Montant fixe en dollars' },
      ],
      sondage: id ? _sondageLire(id) : null,
    };
  };
const _sondageEcrireCoeur = (patch) => {
    if (typeof Staff !== 'undefined' && !Staff.can('loyalty:edit')) return { ok: false, motif: 'droit' };
    const d = (patch && typeof patch === 'object') ? patch : {};
    const name = String(d.nom || '').trim();
    if (!name) return { ok: false, motif: 'nom' };
    const questions = (Array.isArray(d.questions) ? d.questions : [])
      .map((q, i) => {
        const type = ['rating', 'text', 'choice'].indexOf(q && q.type) >= 0 ? q.type : 'rating';
        const label = String((q && q.libelle) || '').trim();
        if (!label) return null;
        const opts = type === 'choice'
          ? (Array.isArray(q.options) ? q.options : String(q.options || '').split('\n'))
              .map((o) => String(o).trim()).filter(Boolean)
          : null;
        // Une question à choix sans choix est un piège : le client ne peut
        // répondre à rien, et le sondage compte quand même une invitation.
        if (type === 'choice' && (!opts || !opts.length)) return { _mauvais: label };
        return { id: (q && q.id) || ('q' + Date.now() + i), type, label,
                 required: !(q && q.obligatoire === false), ...(opts ? { options: opts } : {}) };
      })
      .filter(Boolean);
    const sansChoix = questions.find((q) => q._mauvais);
    if (sansChoix) return { ok: false, motif: 'choix_vides', detail: sansChoix._mauvais };
    if (!questions.length) return { ok: false, motif: 'questions' };

    const r = d.recompense || {};
    const reward = {
      enabled: !!r.active,
      type: (r.type === 'fixed') ? 'fixed' : 'percent',
      value: Number(r.valeur) > 0 ? Number(r.valeur) : 10,
      expiryDays: Number(r.jours) > 0 ? Number(r.jours) : 30,
      message: String(r.message || '').trim(),
    };
    const commun = {
      name, trigger: TRIGGER_LABELS[d.declencheur] ? d.declencheur : 'delivered',
      emailIntro: String(d.intro || '').trim(),
      questions, reward, active: d.actif !== false,
    };
    const list = getSurveys();
    const cle = String(d.id || '');
    let id = cle;
    if (cle) {
      const i = list.findIndex((s) => s.id === cle);
      if (i < 0) return { ok: false, motif: 'introuvable' };
      list[i] = { ...list[i], ...commun, updatedAt: nowISO() };
    } else {
      id = nid('surv');
      list.push({ id, ...commun, createdAt: nowISO() });
    }
    putSurveys(list);
    return { ok: true, id, nom: name, nouveau: !cle, questions: questions.length };
  };
const _fidelisationDonnees = () => {
    const _can = (p) => (typeof Staff === 'undefined') || Staff.can(p);
    const surveys = getSurveys().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    const responses = getResponses();
    const invites = getInvites();
    const nomSondage = (id) => (surveys.find((x) => x.id === id) || {}).name || id;

    const notes = responses.flatMap((r) => Object.values(r.answers || {})
      .filter((v) => typeof v === 'number' && v >= 1 && v <= 5));
    const avecCode = responses.filter((r) => r.promoCode);

    return {
      peutModifier: _can('loyalty:edit'),
      courrielNotification: _getSurveyNotifyEmail() || '',
      /* LE JOURNAL DES COMMENTAIRES (2026-10-06) : les 365 derniers jours, du plus récent au plus
         ancien. Au-delà, le serveur les efface (cron-daily-stats.php) — les avis sur les articles,
         eux, sont ailleurs et se gardent. */
      commentaires: (() => {
        const limite = Date.now() - 365 * 86400000;
        const ordres = (typeof DB !== 'undefined' && DB.getOrders) ? DB.getOrders() : [];
        return responses
          .map((r) => {
            const txt = r.comment || Object.values(r.answers || {}).find((v) => typeof v === 'string' && v.trim()) || '';
            const t = new Date(r.respondedAt || r.createdAt || 0).getTime();
            const notes = Object.values(r.answers || {}).filter((v) => typeof v === 'number' && v >= 1 && v <= 5);
            const o = r.orderId ? ordres.find((x) => x.id === r.orderId) : null;
            return { t, date: r.respondedAt || r.createdAt || '', texte: String(txt).trim(), note: notes.length ? notes[0] : null,
              client: (o && o.shipping ? ((o.shipping.firstName || '') + ' ' + (o.shipping.lastName || '')).trim() : '') || r.email || '',
              commande: (o && o.orderNumber) || '', sondage: nomSondage(r.surveyId) };
          })
          .filter((c) => c.texte && c.t >= limite)
          .sort((a, b) => b.t - a.t)
          .slice(0, 300);
      })(),
      tuiles: {
        invitations: invites.length,
        reponses: responses.length,
        taux: invites.length ? Math.round(responses.length / invites.length * 100) : 0,
        note: notes.length ? parseFloat((notes.reduce((a, b) => a + b, 0) / notes.length).toFixed(1)) : null,
        nbNotes: notes.length,
        codes: avecCode.length,
        codesUtilises: avecCode.filter((r) => r.promoUsed).length,
      },
      sondages: surveys.map((s) => {
        const inv = invites.filter((i) => i.surveyId === s.id);
        const rep = responses.filter((r) => r.surveyId === s.id);
        return {
          id: s.id, nom: s.name || '',
          declencheur: TRIGGER_LABELS[s.trigger] || s.trigger || '',
          nbQuestions: (s.questions || []).length,
          invitations: inv.length, reponses: rep.length,
          // (2026-11-22, sa capture : « 200 % ») une réponse sans invitation (essai, lien partagé) ne fait pas passer le taux au-dessus de 100 %
          taux: inv.length ? Math.min(100, Math.round(rep.length / inv.length * 100)) : 0,
          recompense: s.rewardEnabled
            ? ((s.rewardType === 'fixed' ? (s.rewardValue + ' $') : (s.rewardValue + ' %'))
               + (s.rewardExpiryDays ? ' · ' + s.rewardExpiryDays + ' j' : ''))
            : '',
          actif: s.active !== false,
        };
      }),
      /* ⚠ CES DEUX LISTES SONT PLAFONNÉES À 100, ET LEUR TOTAL VOYAGE AVEC ELLES.
         Sans lui, la fenêtre ne peut pas dire « 100 sur 4 500 » : elle montre cent
         lignes qui s'arrêtent net, pendant que la tuile du haut annonce le vrai
         compte — l'écran se contredit, et rien n'explique où sont passées les
         autres. C'est la convention des autres cœurs (`accesTotal`, `printsTotal`,
         `recherchesTotal` dans staff.js) ; celui-ci était le seul à ne pas la suivre.
         Le plafond lui-même reste : c'est la taille de la réponse qu'il protège. */
      recompensesTotal: avecCode.length,
      invitationsTotal: invites.length,
      recompenses: avecCode
        .sort((a, b) => new Date(b.respondedAt) - new Date(a.respondedAt))
        .slice(0, 100)
        .map((r) => ({
          code: r.promoCode, sondage: nomSondage(r.surveyId),
          commande: (r.orderId || '').slice(0, 14),
          date: r.respondedAt ? new Date(r.respondedAt).toLocaleDateString('fr-CA') : '',
          utilise: !!r.promoUsed,
        })),
      invitations: invites
        .sort((a, b) => new Date(b.sentAt) - new Date(a.sentAt))
        .slice(0, 100)
        .map((i) => ({
          id: i.id, sondage: nomSondage(i.surveyId),
          courriel: i.email || '',
          declencheur: TRIGGER_LABELS[i.trigger] || i.trigger || '',
          lien: i.link || '',
          date: i.sentAt ? new Date(i.sentAt).toLocaleDateString('fr-CA') : '',
          repondu: i.status === 'responded',
        })),
    };
  };
const _fidelisationSondage = (id) => {
    const s = getSurveys().find((x) => x.id === String(id || ''));
    if (!s) return null;
    const rep = getResponses().filter((r) => r.surveyId === s.id);
    return {
      id: s.id, nom: s.name || '',
      declencheur: TRIGGER_LABELS[s.trigger] || s.trigger || '',
      actif: s.active !== false,
      nbReponses: rep.length,
      questions: (s.questions || []).map((q, i) => {
        const reponses = rep.map((r) => (r.answers || {})[q.id != null ? q.id : i])
          .filter((v) => v !== undefined && v !== null && v !== '');
        const notes = reponses.filter((v) => typeof v === 'number');
        return {
          texte: q.text || q.label || ('Question ' + (i + 1)),
          genre: q.type || 'text',
          nbReponses: reponses.length,
          moyenne: notes.length ? parseFloat((notes.reduce((a, b) => a + b, 0) / notes.length).toFixed(1)) : null,
          // Les réponses libres, telles quelles : ce sont les mots des clientes.
          textes: reponses.filter((v) => typeof v === 'string').slice(0, 50),
        };
      }),
    };
  };
const _fidelisationSupprimerSondageCoeur = (id) => {
    if (typeof Staff !== 'undefined' && !Staff.can('loyalty:edit')) return { ok: false, motif: 'droit' };
    const s = getSurveys().find((x) => x.id === String(id || ''));
    if (!s) return { ok: false, motif: 'introuvable' };
    const perdues = getResponses().filter((r) => r.surveyId === s.id).length;
    putSurveys(getSurveys().filter((x) => x.id !== s.id));
    putResponses(getResponses().filter((r) => r.surveyId !== s.id));
    putInvites(getInvites().filter((i) => i.surveyId !== s.id));
    return { ok: true, nom: s.name || '', reponsesPerdues: perdues };
  };
const _fidelisationSupprimerInviteCoeur = (id) => {
    if (typeof Staff !== 'undefined' && !Staff.can('loyalty:edit')) return { ok: false, motif: 'droit' };
    const i = getInvites().find((x) => x.id === String(id || ''));
    if (!i) return { ok: false, motif: 'introuvable' };
    putInvites(getInvites().filter((x) => x.id !== i.id));
    return { ok: true, courriel: i.email || '' };
  };
const _fidelisationViderInvitesCoeur = () => {
    if (typeof Staff !== 'undefined' && !Staff.can('loyalty:edit')) return { ok: false, motif: 'droit' };
    const n = getInvites().length;
    if (!n) return { ok: false, motif: 'rien' };
    putInvites([]);
    return { ok: true, efface: n };
  };
const _fidelisationNotificationCoeur = (courriel) => {
    if (typeof Staff !== 'undefined' && !Staff.can('loyalty:edit')) return { ok: false, motif: 'droit' };
    const v = String(courriel || '').trim();
    if (v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return { ok: false, motif: 'courriel' };
    localStorage.setItem('elg_survey_notify_email', v);
    return { ok: true, courriel: v };
  };
const pointsReglages = () => {
    let c = {}; try { c = JSON.parse(localStorage.getItem('elg_loyalty_pts') || '{}') || {}; } catch (e) { c = {}; }
    const n = (v, d) => (isFinite(parseFloat(v)) ? parseFloat(v) : d);
    return { actif: !!c.actif, ptsParDollar: Math.max(0, n(c.ptsParDollar, 1)), valeurPoint: Math.max(0, n(c.valeurPoint, 0.01)),
      plafondPct: Math.min(100, Math.max(0, n(c.plafondPct, 25))), minPoints: Math.max(0, Math.floor(n(c.minPoints, 0))),
      // Les avis récompensés (2026-10-07) — mêmes défauts que lib-points.php (pts_reglages).
      avisActif: !!c.avisActif, avisPts: Math.max(0, Math.floor(n(c.avisPts, 100))), avisPhotoPts: Math.max(0, Math.floor(n(c.avisPhotoPts, 200))),
      // `avisOffert` : calculé par le SERVEUR (avisActif ET boutique lancée), servi en lecture seule.
      avisOffert: !!c.avisOffert };
  };
const _pointsReglagesDonnees = () => {
    const _can = (p) => (typeof Staff === 'undefined') || Staff.can(p);
    if (!_can('loyalty')) return { ok: false, motif: 'droit' };
    const users = (DB.getUsers ? DB.getUsers() : []).filter((u) => u && u.role !== 'admin' && u.role !== 'superadmin' && !u.deleted);
    const clients = users.filter((u) => (u.points || 0) > 0).sort((a, b) => (b.points || 0) - (a.points || 0)).slice(0, 200)
      .map((u) => ({ id: u.id, nom: ((u.firstName || '') + ' ' + (u.lastName || '')).trim(), courriel: u.email || '', points: u.points || 0 }));
    const cfg = pointsReglages();
    return { ok: true, cfg, peutModifier: _can('loyalty:edit'), clients,
      enCirculation: users.reduce((s, u) => s + (u.points || 0), 0), valeurEnCirculation: Math.round(users.reduce((s, u) => s + (u.points || 0), 0) * cfg.valeurPoint * 100) / 100,
      // Avec le solde (2026-10-06) : la fenêtre des soldes liste, cherche et trie TOUS les clients.
      tousClients: users.map((u) => ({ id: u.id, nom: ((u.firstName || '') + ' ' + (u.lastName || '')).trim(), courriel: u.email || '', points: u.points || 0 })) };
  };
const _pointsReglagesEcrire = async (cfg) => {
    if (typeof Staff !== 'undefined' && !Staff.can('loyalty:edit')) return { ok: false, motif: 'droit' };
    const n = (v) => parseFloat(String(v == null ? '' : v).replace(',', '.'));
    const c = { actif: !!(cfg && cfg.actif), ptsParDollar: n(cfg && cfg.ptsParDollar), valeurPoint: n(cfg && cfg.valeurPoint), plafondPct: n(cfg && cfg.plafondPct), minPoints: Math.floor(n(cfg && cfg.minPoints) || 0) };
    /* Les avis récompensés (2026-10-07). ⚠ Un appel qui ne les porte pas (ancienne fenêtre) GARDE
       les valeurs enregistrées : sans ce repli, enregistrer le taux par dollar éteindrait les avis. */
    const prec = pointsReglages();
    const aAvis = !!cfg && Object.prototype.hasOwnProperty.call(cfg, 'avisActif');
    c.avisActif = aAvis ? !!cfg.avisActif : prec.avisActif;
    c.avisPts = aAvis ? Math.floor(n(cfg.avisPts)) : prec.avisPts;
    c.avisPhotoPts = aAvis ? Math.floor(n(cfg.avisPhotoPts)) : prec.avisPhotoPts;
    if (!(c.ptsParDollar >= 0 && c.ptsParDollar <= 100)) return { ok: false, motif: 'pts_par_dollar' };
    if (!(c.valeurPoint > 0 && c.valeurPoint <= 10)) return { ok: false, motif: 'valeur_point' };
    if (!(c.plafondPct >= 0 && c.plafondPct <= 100)) return { ok: false, motif: 'plafond' };
    if (!(c.minPoints >= 0)) c.minPoints = 0;
    if (!(c.avisPts >= 0 && c.avisPts <= 100000)) return { ok: false, motif: 'avis_pts' };
    if (!(c.avisPhotoPts >= 0 && c.avisPhotoPts <= 100000)) return { ok: false, motif: 'avis_photo_pts' };
    const json = JSON.stringify(c);
    if (TursoDB.setLocalOnly) TursoDB.setLocalOnly('elg_loyalty_pts', c); else localStorage.setItem('elg_loyalty_pts', json);
    try { await TursoDB.setConfig('loyalty_pts', json); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
    try { if (typeof Staff !== 'undefined' && Staff.addLog) Staff.addLog('action', 'Programme de points : ' + (c.actif ? 'actif' : 'inactif') + ', ' + c.ptsParDollar + ' pt/$, 1 pt = ' + c.valeurPoint + ' $, plafond ' + c.plafondPct + ' %, avis récompensés ' + (c.avisActif ? c.avisPts + ' / ' + c.avisPhotoPts + ' pts avec photo' : 'inactifs') + '.', { section: 'loyalty' }); } catch (e) {}
    return { ok: true, cfg: c };
  };
const _pointsAjusterCoeur = async (userId, delta, motif) => {
    if (typeof Staff !== 'undefined' && !Staff.can('loyalty:edit')) return { ok: false, motif: 'droit' };
    const d = parseInt(delta, 10), m = String(motif || '').trim();
    if (!userId || !d || !m) return { ok: false, motif: 'incomplet' };
    try {
      const r = await TursoDB.pointsAjuster(userId, d, m);
      // Le cache local suit le solde du serveur, SANS être renvoyé (setLocalOnly) : le serveur fait foi.
      if (r && r.ok && TursoDB.setLocalOnly) TursoDB.setLocalOnly('elg_users', (DB.getUsers() || []).map((u) => u && u.id === userId ? Object.assign({}, u, { points: r.solde }) : u));
      return r || { ok: false, motif: 'echec' };
    } catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
return { _fidelisationDonnees, _sondageFormDonnees, _sondageEcrireCoeur, _fidelisationSondage, _fidelisationSupprimerSondageCoeur, _fidelisationSupprimerInviteCoeur, _fidelisationViderInvitesCoeur, _pointsReglagesDonnees, _pointsReglagesEcrire, _pointsAjusterCoeur, _fidelisationNotificationCoeur };
})();
const Ambassadrices = (() => {
const DEFAUT = {
    actif: false,
    titre: 'Programme Ambassadrices',
    titreEN: 'Ambassador Programme',
    texte: 'Vous aimez nos vêtements et vous les partagez avec votre communauté ? Devenez ambassadrice SANDRIZA : vous recevez un code promo personnel à offrir à celles qui vous suivent, et chaque achat fait avec votre code vous rapporte une récompense.',
    texteEN: 'Do you love our clothes and share them with your community? Become a SANDRIZA ambassador: you receive a personal promo code to offer to your followers, and every purchase made with your code earns you a reward.',
    rabaisClientPct: 15,
    recompense: { type: 'credit', valeur: 10 },
    delaiJours: 30,
  };
const TYPES = ['credit', 'points', 'pourcentage', 'fixe'];
const reglages = () => {
    let c = {};
    try { c = JSON.parse(localStorage.getItem('elg_ambassadrices_cfg') || '{}') || {}; } catch (e) { c = {}; }
    if (!c || typeof c !== 'object') c = {};
    const r = (c.recompense && typeof c.recompense === 'object') ? c.recompense : {};
    const type = TYPES.indexOf(r.type) >= 0 ? r.type : 'credit';
    const max = type === 'fixe' ? 1000 : 100;
    const v = parseFloat(r.valeur);
    const ent = (x, min, mx, def) => { const n = parseInt(x, 10); return isFinite(n) ? Math.min(mx, Math.max(min, n)) : def; };
    const txt = (x, def) => (typeof x === 'string' && x.trim()) ? x : def;
    return {
      actif: c.actif === true,
      titre: txt(c.titre, DEFAUT.titre), titreEN: txt(c.titreEN, DEFAUT.titreEN),
      texte: txt(c.texte, DEFAUT.texte), texteEN: txt(c.texteEN, DEFAUT.texteEN),
      rabaisClientPct: ent(c.rabaisClientPct, 1, 90, DEFAUT.rabaisClientPct),
      recompense: { type, valeur: isFinite(v) ? Math.min(max, Math.max(0, v)) : DEFAUT.recompense.valeur },
      delaiJours: ent(c.delaiJours, 0, 365, DEFAUT.delaiJours),
    };
  };
const actif = () => reglages().actif;
const _peut = (p) => (typeof Staff === 'undefined') || !Staff.can || Staff.can(p);
const _motif = (e) => {
    const s = (e && e.status) || 0, m = String((e && e.message) || '');
    if (s === 401) return 'session';
    if (s === 403) return m === 'role' ? 'role' : 'droit';
    if (s === 409 && m === 'pas_lance') return 'pas_lance';
    if (s === 502) return 'reseau';
    return 'echec';
  };
const _miroir = (cfg) => {
    if (!cfg || typeof cfg !== 'object') return;
    try { if (TursoDB.setLocalOnly) TursoDB.setLocalOnly('elg_ambassadrices_cfg', cfg); else localStorage.setItem('elg_ambassadrices_cfg', JSON.stringify(cfg)); } catch (e) {}
    // Le lien « Ambassadrices » du pied de page suit l'interrupteur.
    try { if (typeof App !== 'undefined' && App.renderFooter) App.renderFooter(); } catch (e) {}
  };
const _donnees = async () => {
    let r;
    try { r = await TursoDB.ambassadricesBilan('etat'); }
    catch (e) { return { ok: false, motif: _motif(e), detail: String((e && e.message) || '') }; }
    if (!r || !r.ok) return { ok: false, motif: 'echec' };
    _miroir(r.cfg);
    const c = Object.assign({}, DEFAUT, r.cfg || {});
    ['titre', 'titreEN', 'texte', 'texteEN'].forEach((k) => { if (!c[k]) c[k] = DEFAUT[k]; });
    return { ok: true, peutModifier: _peut('loyalty:edit'), cfg: c, ambassadrices: r.ambassadrices || [],
      demandes: r.demandes || [], demandesTotal: r.demandesTotal || 0, lance: !!r.lance, peutVerser: !!r.peutVerser };
  };
const _journal = (t) => { try { if (typeof Staff !== 'undefined' && Staff.addLog) Staff.addLog('action', t, { section: 'loyalty' }); } catch (e) {} };
const _admin = async (mode, saisie) => {
    if (!_peut('loyalty:edit')) return { ok: false, motif: 'droit' };
    let r;
    try { r = await TursoDB.ambassadricesAdmin(mode, saisie); }
    catch (e) { return { ok: false, motif: _motif(e), detail: String((e && e.message) || '') }; }
    return r || { ok: false, motif: 'echec' };
  };
const _reglagesEcrire = async (saisie) => {
    const s = (saisie && typeof saisie === 'object') ? saisie : {};
    const n = (x) => parseFloat(String(x == null ? '' : x).replace(',', '.'));
    const type = TYPES.indexOf(s.type) >= 0 ? s.type : 'credit';
    const val = n(s.valeur), pct = n(s.rabaisClientPct), del = n(s.delaiJours);
    if (!(pct >= 1 && pct <= 90)) return { ok: false, motif: 'rabais' };
    if (!(val >= 0 && val <= (type === 'fixe' ? 1000 : 100))) return { ok: false, motif: 'valeur' };
    if (!(del >= 0 && del <= 365)) return { ok: false, motif: 'delai' };
    const cfg = { actif: !!s.actif, titre: String(s.titre || '').trim(), titreEN: String(s.titreEN || '').trim(),
      texte: String(s.texte || '').trim(), texteEN: String(s.texteEN || '').trim(),
      rabaisClientPct: Math.round(pct), recompense: { type, valeur: val }, delaiJours: Math.round(del) };
    if (!cfg.titre) return { ok: false, motif: 'titre' };
    const r = await _admin('reglages', cfg);
    if (!r.ok) return r;
    _miroir(r.cfg);
    _journal('Programme Ambassadrices : ' + (cfg.actif ? 'actif' : 'inactif') + ', rabais ' + cfg.rabaisClientPct + ' %, récompense ' + type + ' ' + val + ', délai ' + cfg.delaiJours + ' j.');
    return Object.assign(await _donnees(), { ok: true });
  };
const _ambassadriceEcrire = async (saisie) => {
    const s = (saisie && typeof saisie === 'object') ? saisie : {};
    const r = await _admin('enregistrer', { id: s.id || '', nom: s.nom, courriel: s.courriel, reseaux: s.reseaux, notes: s.notes,
      code: String(s.code || '').trim().toUpperCase(), actif: s.actif !== false, userId: s.userId || '' });
    if (!r.ok) return r;
    _journal('Ambassadrice ' + (s.id ? 'modifiée' : 'ajoutée') + ' : ' + String(s.nom || '') + ' (' + String(s.code || '').toUpperCase() + (s.actif === false ? ', désactivée' : '') + ').');
    return Object.assign(await _donnees(), { ok: true, id: r.id, sansCompte: !r.userId });
  };
const _demandeTraiter = async (id, statut) => {
    const r = await _admin('demande', { id: String(id || ''), statut: String(statut || '') });
    if (!r.ok) return r;
    return Object.assign(await _donnees(), { ok: true });
  };
const _verser = async () => {
    if (!_peut('loyalty:edit')) return { ok: false, motif: 'droit' };
    let r;
    try { r = await TursoDB.ambassadricesBilan('verser'); }
    catch (e) { return { ok: false, motif: _motif(e), detail: String((e && e.message) || '') }; }
    if (!r || !r.ok) return { ok: false, motif: 'echec' };
    const verse = r.verse || [], sautees = r.sautees || [];
    _journal('Programme Ambassadrices : récompenses versées à ' + verse.length + ' ambassadrice(s)' + (sautees.length ? ', ' + sautees.length + ' sautée(s)' : '') + '.');
    return Object.assign(await _donnees(), { ok: true, resultat: { verse, sautees } });
  };
return { _donnees, _reglagesEcrire, _ambassadriceEcrire, _demandeTraiter, _verser };
})();
const Parrainage = (() => {
const DEFAUT = { actif: false, montantAmie: 10, montantMarraine: 10, minimumCommande: 50, delaiJours: 30 };
const reglages = () => {
    let c = {};
    try { c = JSON.parse(localStorage.getItem('elg_parrainage_cfg') || '{}') || {}; } catch (e) { c = {}; }
    if (!c || typeof c !== 'object') c = {};
    const n = (k, min, max) => { const v = parseFloat(c[k]); return isFinite(v) ? Math.min(max, Math.max(min, Math.round(v * 100) / 100)) : DEFAUT[k]; };
    return { actif: c.actif === true, montantAmie: n('montantAmie', 1, 500), montantMarraine: n('montantMarraine', 0, 500),
      minimumCommande: n('minimumCommande', 0, 5000), delaiJours: Math.round(n('delaiJours', 0, 365)) };
  };
const actif = () => reglages().actif;
const _peut = (p) => (typeof Staff === 'undefined') || !Staff.can || Staff.can(p);
const _motif = (e) => {
    const s = (e && e.status) || 0, m = String((e && e.message) || '');
    if (s === 401) return 'session';
    if (s === 403) return m === 'role' ? 'role' : 'droit';
    if (s === 409 && m === 'pas_lance') return 'pas_lance';
    if (s === 409 && m === 'inactif') return 'inactif';
    if (s === 502) return 'reseau';
    return 'echec';
  };
const _journal = (t) => { try { if (typeof Staff !== 'undefined' && Staff.addLog) Staff.addLog('action', t, { section: 'loyalty' }); } catch (e) {} };
const _donnees = async () => {
    let r;
    try { r = await TursoDB.parrainageAdmin('etat'); }
    catch (e) { return { ok: false, motif: _motif(e), detail: String((e && e.message) || '') }; }
    if (!r || !r.ok) return { ok: false, motif: 'echec' };
    return { ok: true, peutModifier: _peut('loyalty:edit'), cfg: Object.assign({}, DEFAUT, r.cfg || {}), lignes: r.lignes || [],
      lignesTotal: r.lignesTotal || 0, totaux: r.totaux || {}, lance: !!r.lance, peutVerser: !!r.peutVerser };
  };
const _reglagesEcrire = async (saisie) => {
    if (!_peut('loyalty:edit')) return { ok: false, motif: 'droit' };
    const s = (saisie && typeof saisie === 'object') ? saisie : {};
    const n = (x) => parseFloat(String(x == null ? '' : x).replace(',', '.'));
    const c = { actif: !!s.actif, montantAmie: n(s.montantAmie), montantMarraine: n(s.montantMarraine), minimumCommande: n(s.minimumCommande), delaiJours: n(s.delaiJours) };
    if (!(c.montantAmie >= 1 && c.montantAmie <= 500)) return { ok: false, motif: 'montant_amie' };
    if (!(c.montantMarraine >= 0 && c.montantMarraine <= 500)) return { ok: false, motif: 'montant_marraine' };
    if (!(c.minimumCommande >= 0 && c.minimumCommande <= 5000)) return { ok: false, motif: 'minimum' };
    if (!(c.delaiJours >= 0 && c.delaiJours <= 365)) return { ok: false, motif: 'delai' };
    c.montantAmie = Math.round(c.montantAmie * 100) / 100; c.montantMarraine = Math.round(c.montantMarraine * 100) / 100;
    c.minimumCommande = Math.round(c.minimumCommande * 100) / 100; c.delaiJours = Math.round(c.delaiJours);
    try {
      if (TursoDB.setLocalOnly) TursoDB.setLocalOnly('elg_parrainage_cfg', c); else localStorage.setItem('elg_parrainage_cfg', JSON.stringify(c));
      await TursoDB.setConfig('parrainage_cfg', JSON.stringify(c));
    } catch (e) { return { ok: false, motif: _motif(e), detail: String((e && e.message) || e) }; }
    _journal('Parrainage : ' + (c.actif ? 'actif' : 'inactif') + ', amie ' + c.montantAmie + ' $ dès ' + c.minimumCommande + ' $, marraine ' + c.montantMarraine + ' $, délai ' + c.delaiJours + ' j.');
    return Object.assign(await _donnees(), { ok: true });
  };
const _verser = async () => {
    if (!_peut('loyalty:edit')) return { ok: false, motif: 'droit' };
    let r;
    try { r = await TursoDB.parrainageAdmin('verser'); }
    catch (e) { return { ok: false, motif: _motif(e), detail: String((e && e.message) || '') }; }
    if (!r || !r.ok) return { ok: false, motif: 'echec' };
    const verse = r.verse || [], sautees = r.sautees || [];
    _journal('Parrainage : ' + verse.length + ' récompense(s) versée(s) en crédit boutique' + (sautees.length ? ', ' + sautees.length + ' non versée(s)' : '') + '.');
    return Object.assign(await _donnees(), { ok: true, resultat: { verse, sautees } });
  };
return { _donnees, _reglagesEcrire, _verser };
})();
const Paliers = (() => {
const DEFAUT_PALIERS = [
    { nom: 'Initiée', nomEN: 'Insider', seuil: 0, avantages: { livraisonGratuite: false, accesAnticipe: false, bonusPointsPct: 0 } },
    { nom: 'Privilège', nomEN: 'Privilege', seuil: 500, avantages: { livraisonGratuite: true, accesAnticipe: true, bonusPointsPct: 10 } },
  ];
const MAX = 6;
const CLE_SESSION = 'sz_palier_etat';
const VIE = 10 * 60000;
const _isEN = () => typeof Lang !== 'undefined' && Lang.isEN && Lang.isEN();
const _esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const _argent = (n, en) => {
    if (typeof Currency !== 'undefined' && Currency.fmt) { try { return Currency.fmt(n); } catch (e) {} }
    const v = Number(n || 0).toLocaleString(en ? 'en-CA' : 'fr-CA', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return en ? '$' + v : v + ' $';
  };
const _borner = (c) => {
    const src = (c && Array.isArray(c.paliers) && c.paliers.length) ? c.paliers : DEFAUT_PALIERS;
    const l = [];
    src.forEach((p) => {
      if (!p || typeof p !== 'object' || l.length >= MAX) return;
      const nom = typeof p.nom === 'string' ? p.nom.trim().slice(0, 40) : '';
      if (!nom) return;
      const a = (p.avantages && typeof p.avantages === 'object') ? p.avantages : {};
      const s = parseFloat(p.seuil), b = parseFloat(a.bonusPointsPct);
      l.push({ nom, nomEN: typeof p.nomEN === 'string' ? p.nomEN.trim().slice(0, 40) : '',
        seuil: isFinite(s) ? Math.min(100000, Math.max(0, Math.round(s * 100) / 100)) : 0,
        avantages: { livraisonGratuite: !!a.livraisonGratuite, accesAnticipe: !!a.accesAnticipe,
          bonusPointsPct: isFinite(b) ? Math.min(100, Math.max(0, Math.round(b * 10) / 10)) : 0 } });
    });
    l.sort((x, y) => x.seuil - y.seuil);
    /* L'ACCÈS ANTICIPÉ AUTOMATIQUE (2026-10-07, sa demande : « dès que j'ajoute de nouveaux produits,
       ils doivent tomber dans cet accès »). Allumé par défaut ; durée en HEURES, 1 à 720 —
       48 par défaut (sa décision du 2026-10-07 : « passe de 7 jours à 48 heures »). */
    const hr = parseInt(c && c.anticipeHeures, 10);
    return { actif: !!(c && c.actif === true), paliers: l,
      anticipeAuto: !(c && c.anticipeAuto === false), anticipeHeures: (hr >= 1 && hr <= 720) ? hr : 48 };
  };
const reglages = () => {
    let c = {};
    try { c = JSON.parse(localStorage.getItem('elg_paliers_cfg') || '{}') || {}; } catch (e) { c = {}; }
    return _borner(c && typeof c === 'object' ? c : {});
  };
const actif = () => reglages().actif;
const nom = (p, en) => (p ? ((en && p.nomEN) ? p.nomEN : p.nom) : '');
const _client = () => {
    const u = (typeof Auth !== 'undefined' && Auth.getCurrentUser) ? Auth.getCurrentUser() : null;
    return (u && (!u.role || u.role === 'customer')) ? u : null;
  };
let _etat = null, _uid = '', _at = 0, _enCours = null;
const _signature = (e) => (e && e.palier) ? [e.palier.nom, !!e.palier.avantages.livraisonGratuite, !!e.palier.avantages.accesAnticipe].join('|') : '';
const charger = (force) => {
    const u = _client();
    if (!u || !actif() || typeof TursoDB === 'undefined' || !TursoDB.palierEtat) return Promise.resolve(null);
    if (!force && _etat && _uid === u.id && Date.now() - _at < VIE) return Promise.resolve(_etat);
    if (_enCours) return _enCours;
    const avant = _uid === u.id ? _signature(_etat) : '';
    _enCours = (async () => {
      let r = null;
      try { r = await TursoDB.palierEtat(); } catch (e) { r = null; }
      _enCours = null;
      if (!r || !r.ok) { _at = Date.now(); return _uid === u.id ? _etat : null; }   // on ne martèle pas un serveur en panne
      _etat = { actif: !!r.actif, depense: +r.depense || 0, index: r.index, palier: r.palier || null, suivant: r.suivant || null, reste: +r.reste || 0 };
      _uid = u.id; _at = Date.now();
      try { sessionStorage.setItem(CLE_SESSION, JSON.stringify({ uid: _uid, at: _at, etat: _etat })); } catch (e) {}
      _remplirCarte();
      if (_signature(_etat) !== avant) _apresChangement();
      _anticipesSiDroit();
      return _etat;
    })();
    return _enCours;
  };
const _apresChangement = () => {
    const h = (location.hash || '').split('?')[0];
    try {
      if (h === '#checkout' && typeof Cart !== 'undefined' && Cart.refreshCoSummary) Cart.refreshCoSummary();
      else if (h === '#cart' || h === '#acces-anticipe' || ((h === '#shop' || h === '#home' || h === '' || h === '#product') && _anticipesEnAttente())) { if (typeof App !== 'undefined' && App.render) App.render(); }
    } catch (e) {}
  };
const courant = () => {
    if (!actif()) return null;
    const u = _client();
    if (!u) return null;
    if (_uid !== u.id || !_etat || Date.now() - _at >= VIE) charger(false);
    else _anticipesSiDroit();
    return (_uid === u.id) ? _etat : null;
  };
const _avantage = (k) => { const e = courant(); return !!(e && e.palier && e.palier.avantages && e.palier.avantages[k]); };
let _privesEtat = '';
let _privesUid = '';
const _anticipesSiDroit = () => {
    const u = _client();
    if (!u || !actif() || !(_etat && _etat.palier && _etat.palier.avantages && _etat.palier.avantages.accesAnticipe)) return;
    if (_privesUid === u.id && (_privesEtat === 'encours' || _privesEtat === 'ok')) return;
    if (typeof TursoDB === 'undefined' || !TursoDB.anticipesLire) return;
    _privesEtat = 'encours'; _privesUid = u.id;
    TursoDB.anticipesLire().then((r) => {
      if (r && r.ok && Array.isArray(r.produits)) { DB.produitsPrivesPoser(r.produits); _privesEtat = 'ok'; }
      else { DB.produitsPrivesPoser([]); _privesEtat = 'non'; }
    }).catch(() => { _privesEtat = 'non'; }).then(() => {
      const h = (location.hash || '').split('?')[0];
      if (['#acces-anticipe', '#product', '#shop', '#home', ''].indexOf(h) >= 0 && typeof App !== 'undefined' && App.render) App.render();
    });
  };
const livraisonGratuite = () => _avantage('livraisonGratuite');
const accesAnticipe = () => _avantage('accesAnticipe');
const finAnticipeMs = (p) => {
    if (!p) return 0;
    if (p.accesAnticipe && /^\d{4}-\d{2}-\d{2}$/.test(String(p.publieLe || ''))) {
      const [y, m, d] = String(p.publieLe).split('-').map(Number); return new Date(y, m - 1, d).getTime();
    }
    const c = reglages();
    if (!c.anticipeAuto || p.anticipeExclu) return 0;
    const dep = Date.parse(p.misEnVenteLe || p.createdAt || '');
    return isFinite(dep) ? dep + c.anticipeHeures * 3600000 : 0;
  };
const origineAnticipe = (p) => (p && p.accesAnticipe && p.publieLe) ? 'manuel' : 'auto';
const enAccesAnticipe = (p) => { const f = finAnticipeMs(p); return !!f && Date.now() < f; };
const _anticipesEnAttente = () => { try { return (DB.getProducts() || []).some((p) => p && p.active && enAccesAnticipe(p)); } catch (e) { return false; } };
const _carteCorps = (e) => {
    const en = _isEN();
    const c = reglages();
    if (!e) return '<p class="form-hint" style="margin:0">' + (en ? 'Loading…' : 'Chargement…') + '</p>';
    const p = e.palier, s = e.suivant;
    const avantagesDe = (x) => {
      const a = (x && x.avantages) || {};
      const l = [];
      if (a.livraisonGratuite) l.push(en ? 'Free shipping, no minimum' : 'Livraison gratuite, sans minimum');
      if (a.accesAnticipe) l.push(en ? 'Early access to new arrivals' : 'Accès anticipé aux nouveautés');
      if (a.bonusPointsPct > 0) l.push(en ? `${a.bonusPointsPct}% bonus loyalty points` : `${String(a.bonusPointsPct).replace('.', ',')} % de points de fidélité en prime`);
      return l;
    };
    const mesAv = avantagesDe(p);
    const pct = s ? Math.max(0, Math.min(100, Math.round(((e.depense - (p ? p.seuil : 0)) / Math.max(1, s.seuil - (p ? p.seuil : 0))) * 100))) : 100;
    return `<div style="display:flex;align-items:baseline;gap:.6rem;flex-wrap:wrap;margin:0 0 .5rem">
        <span style="font-size:.74rem;text-transform:uppercase;letter-spacing:.07em;color:#776654">${en ? 'Your status' : 'Votre statut'}</span>
        <strong style="font-family:'Playfair Display',serif;font-size:1.45rem;color:#1a1207">${_esc(p ? nom(p, en) : (en ? 'Member' : 'Membre'))}</strong></div>
      <p class="form-hint" style="margin:0 0 .6rem">${en ? `${_argent(e.depense, true)} in purchases over the last 12 months.` : `${_argent(e.depense, false)} d’achats au cours des 12 derniers mois.`}</p>
      ${s ? `<div role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" aria-label="${en ? 'Progress to the next status' : 'Progression vers le statut suivant'}" style="height:6px;border-radius:4px;background:rgba(0,0,0,.08);overflow:hidden;margin:.2rem 0 .45rem"><i style="display:block;height:100%;width:${pct}%;background:#C49A6C"></i></div>
        <p style="margin:0 0 .7rem;font-size:.9rem">${en ? `Only <strong>${_argent(e.reste, true)}</strong> more to become <strong>${_esc(nom(s, true))}</strong>.` : `Plus que <strong>${_argent(e.reste, false)}</strong> pour devenir <strong>${_esc(nom(s, false))}</strong>.`}</p>` : ''}
      ${mesAv.length ? `<ul style="margin:.2rem 0 .4rem;padding-left:1.2rem;line-height:1.7">${mesAv.map((x) => '<li>' + _esc(x) + '</li>').join('')}</ul>`
        : `<p class="form-hint" style="margin:.2rem 0 .4rem">${s && avantagesDe(s).length ? (en ? 'Next status: ' : 'Au statut suivant : ') + _esc(avantagesDe(s).join(' · ')) : ''}</p>`}
      ${c.paliers.length > 1 ? `<p class="form-hint" style="margin:.4rem 0 0"><a href="#retours/points" onclick="App.navigate('#retours/points');return false">${en ? 'All statuses and their advantages' : 'Tous les statuts et leurs avantages'}</a></p>` : ''}`;
  };
const _remplirCarte = () => { const z = document.getElementById('sz-palier-carte-corps'); if (z) z.innerHTML = _carteCorps(_etat); };
const _peut = (p) => (typeof Staff === 'undefined') || !Staff.can || Staff.can(p);
const _donnees = () => {
    const c = reglages();
    let anticipes = [];
    try {
      anticipes = (DB.getProducts() || []).filter((p) => p && !p.deleted && (p.accesAnticipe || enAccesAnticipe(p)))
        .map((p) => { const f = finAnticipeMs(p); return { id: p.id, nom: p.name || '', publieLe: f ? new Date(f).toLocaleString('fr-CA', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '', actif: !!p.active, enCours: enAccesAnticipe(p), auto: origineAnticipe(p) === 'auto', _f: f }; })
        .sort((a, b) => (a._f || 0) - (b._f || 0));
    } catch (e) { anticipes = []; }
    return { ok: true, peutModifier: _peut('loyalty:edit'), cfg: c, anticipes };
  };
const _reglagesEcrire = async (saisie) => {
    if (!_peut('loyalty:edit')) return { ok: false, motif: 'droit' };
    const s = (saisie && typeof saisie === 'object') ? saisie : {};
    const brut = Array.isArray(s.paliers) ? s.paliers : [];
    if (!brut.length) return { ok: false, motif: 'aucun_palier' };
    if (brut.length > MAX) return { ok: false, motif: 'trop_de_paliers' };
    const vus = {};
    for (const p of brut) {
      const n = String((p && p.nom) || '').trim();
      if (!n) return { ok: false, motif: 'nom' };
      const seuil = parseFloat(String(p.seuil == null ? '' : p.seuil).replace(',', '.'));
      if (!(seuil >= 0 && seuil <= 100000)) return { ok: false, motif: 'seuil' };
      if (vus[seuil]) return { ok: false, motif: 'seuil_double' };
      vus[seuil] = true;
      const b = parseFloat(String(((p.avantages || {}).bonusPointsPct) == null ? '0' : p.avantages.bonusPointsPct).replace(',', '.'));
      if (!(b >= 0 && b <= 100)) return { ok: false, motif: 'bonus' };
    }
    const _hrs = parseInt(s.anticipeHeures, 10);
    if ('anticipeHeures' in s && !(_hrs >= 1 && _hrs <= 720)) return { ok: false, motif: 'anticipe_heures' };
    const c = _borner({ actif: !!s.actif, anticipeAuto: s.anticipeAuto !== false, anticipeHeures: _hrs || reglages().anticipeHeures, paliers: brut.map((p) => ({ nom: p.nom, nomEN: p.nomEN, seuil: parseFloat(String(p.seuil).replace(',', '.')),
      avantages: { livraisonGratuite: !!(p.avantages || {}).livraisonGratuite, accesAnticipe: !!(p.avantages || {}).accesAnticipe,
        bonusPointsPct: parseFloat(String((p.avantages || {}).bonusPointsPct == null ? '0' : p.avantages.bonusPointsPct).replace(',', '.')) } })) });
    try {
      if (TursoDB.setLocalOnly) TursoDB.setLocalOnly('elg_paliers_cfg', c); else localStorage.setItem('elg_paliers_cfg', JSON.stringify(c));
      await TursoDB.setConfig('paliers_cfg', JSON.stringify(c));
    } catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
    try { if (typeof Staff !== 'undefined' && Staff.addLog) Staff.addLog('action', 'Paliers de fidélité : ' + (c.actif ? 'actifs' : 'inactifs') + ', ' + c.paliers.map((p) => p.nom + ' (' + p.seuil + ' $)').join(', ') + '.', { section: 'loyalty' }); } catch (e) {}
    return Object.assign(_donnees(), { ok: true });
  };
return { _donnees, _reglagesEcrire };
})();
return { Loyalty, Ambassadrices, Parrainage, Paliers, TursoDB };
};
