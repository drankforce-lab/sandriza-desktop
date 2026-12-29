'use strict';
/* ══ LA CONNEXION DU PERSONNEL, NATIVE (étape 8.2 — sa décision du 2026-11-30 : tout en natif) ══
   RIEN N'EST RÉÉCRIT : connexion-coeur.js est GÉNÉRÉ (tools/coeur-generer.js, tools/coeurs/connexion.js) depuis
   pont.js (les portes connexion*) et staff.js (le parcours : mot de passe, code de vérification, clé
   d'identification, NIP de maintenance, changement de mot de passe, questions de sécurité), avec RateLimit (data.js)
   et qr.js. La session posée (elg_staff_session) est une clé du magasin.

   Ce que le domaine fournit à la place du NAVIGATEUR :
     · sessionStorage — la « session d'onglet » du parcours (jeton en attente, code en attente) : tenue par l'application
       d'une opération à l'autre, oubliée à sa fermeture (comme un onglet) ;
     · navigator.credentials — la clé d'identification (WebAuthn) : options et réponses SÉRIALISÉES (octets en base64)
       vers un moteur de rendu qui la possède (effet `webauthn`) ; sans lui, « ce poste ne propose pas de clé » ;
     · window.sandrizaDesktop.sessionFermee — la coquille apprend la fin de session (effet `sessionFermee`) ;
     · window.sandrizaDesktop.decompte / attirerAttention — l'avertissement d'inactivité : la fenêtre NATIVE du
       décompte, toujours au-dessus (la même que la page appelle aujourd'hui), effets `decompte` et `attirerAttention` ;
     · document, App — l'interface de la PAGE (modales, redessin) : rien à dessiner ici.
   LA SESSION OUVERTE (session:activite, session:rester, session:fermer) vit dans le MÊME cœur : la surveillance
   d'inactivité (avertissement après le délai des réglages de sécurité, déconnexion au bout du décompte) et le
   rafraîchissement de la session au serveur (toutes les 30 min) sont ceux de staff.js, copiés tels quels — leurs
   minuteries tournent dans l'application. L'activité, ce sont les gestes dans les fenêtres de l'application (elles
   appellent session:activite), comme aujourd'hui. ⚠ « Un travail en cours suspend l'avertissement » (une fenêtre
   d'édition ouverte) lisait le DOM de la page : sans page, il ne suspend rien (document vide). */
const { domaine } = require('../porte-pont');

const OPS = {
  'connexion:contexte': 'connexionContexte', 'connexion:captcha': 'connexionCaptchaRequis', 'connexion:entrer': 'connexionEntrer',
  'connexion:mfa': 'connexionMfa', 'connexion:mfaAbandon': 'connexionMfaAbandon', 'connexion:oubli': 'connexionOubli', 'connexion:nip': 'connexionNip',
  'connexion:maintenance': 'connexionMaintenance', 'connexion:ecranWeb': 'connexionEcranWeb', 'connexion:ouvrir': 'connexionOuvrir',
  'connexion:mfaConfig': 'connexionMfaConfig', 'connexion:cle': 'connexionCle', 'connexion:cleEntrer': 'connexionCleEntrer',
  'connexion:cleAjouter': 'connexionCleAjouter', 'connexion:cleDecliner': 'connexionCleDecliner', 'connexion:mfaConfigConfirmer': 'connexionMfaConfigConfirmer',
  'connexion:mdpDonnees': 'connexionMdpDonnees', 'connexion:mdpEcrire': 'connexionMdpEcrire', 'connexion:questionsDonnees': 'connexionQuestionsDonnees',
  'connexion:questionsEcrire': 'connexionQuestionsEcrire',
  'session:activite': 'sessionActivite', 'session:rester': 'sessionRester', 'session:fermer': 'sessionFermer',
};

// ── les octets à travers la frontière (WebAuthn) ──
const enB64 = (v) => {
  if (v instanceof ArrayBuffer) return { __b64: Buffer.from(new Uint8Array(v)).toString('base64') };
  if (ArrayBuffer.isView(v)) return { __b64: Buffer.from(v.buffer, v.byteOffset, v.byteLength).toString('base64') };
  if (Array.isArray(v)) return v.map(enB64);
  if (v && typeof v === 'object') { const o = {}; for (const k of Object.keys(v)) o[k] = enB64(v[k]); return o; }
  return v;
};
const deB64 = (v) => {
  if (v && typeof v === 'object' && typeof v.__b64 === 'string' && Object.keys(v).length === 1) {
    const b = Buffer.from(v.__b64, 'base64'); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
  }
  if (Array.isArray(v)) return v.map(deB64);
  if (v && typeof v === 'object') { const o = {}; for (const k of Object.keys(v)) o[k] = deB64(v[k]); return o; }
  return v;
};

module.exports = domaine('connexion', (env) => require('../connexion-coeur')(env), OPS, (env) => {
  const C = env.C;
  const lieu = () => C().etat.__lieuPage || {};
  const st = C().etat.__connexionOnglet || (C().etat.__connexionOnglet = new Map());
  const effet = (nom) => { const c = C(); return c.effets && c.effets[nom]; };
  /* data.js _currentSessionToken, À CHAQUE APPEL : la session posée au poste, sinon le jeton en attente (mot de passe
     vérifié, code pas encore), sinon la session client. ⚠ Le jeton du contexte est lu AVANT l'opération : après
     setSession, les requêtes suivantes (fetch_all, journal) doivent porter la session qu'elle vient d'ouvrir. */
  const jetonCourant = () => {
    const m = C().magasin;
    try { const x = JSON.parse(m.get('elg_staff_session')); if (x && x.token) return x.token; } catch (e) {}
    if (st.has('elg_staff_pending_token')) return st.get('elg_staff_pending_token');
    try { const x = JSON.parse(m.get('elg_session')); if (x && x.token) return x.token; } catch (e) {}
    return null;
  };
  const ECR = require('../ecritures');
  const avecJeton = (p) => Object.assign({ session: jetonCourant() }, p || {});
  const webauthn = async (genre, o) => {
    const f = effet('webauthn');
    if (!f) { const e = new Error('Aucune clé d’identification sur ce poste.'); e.name = 'NotSupportedError'; throw e; }
    const r = await f(genre, enB64(o));
    if (!r || r.erreur) { const e = new Error((r && r.erreur && r.erreur.message) || 'annulé'); e.name = (r && r.erreur && r.erreur.name) || 'NotAllowedError'; throw e; }
    const x = deB64(r.credential);
    if (x && x.response && Array.isArray(x.response.transports)) { const t = x.response.transports; x.response.getTransports = () => t; }
    return x;
  };
  const rien = () => {};
  return {
    // pont.js _session : Staff.getSession() — celle du cœur (staff.js copié : la session posée au poste, expiration
    // comprise), pas celle de la page. Lue à l'appel : le cœur est créé après cet environnement.
    _session: () => { try { const a = C().etat.__coeur_connexion && C().etat.__coeur_connexion.api; return (a && a.Staff && a.Staff.getSession) ? a.Staff.getSession() : null; } catch (e) { return null; } },
    turso: Object.assign({}, env.turso, {
      call: (op, p) => C().turso(op, avecJeton(p)),
      _reliableCall: (op, p, libelle) => ECR.fiable(C(), op, avecJeton(p), libelle),
      sessionToken: () => jetonCourant() || '',
    }),
    sessionStorage: {
      getItem: (k) => (st.has(k) ? st.get(k) : null),
      setItem: (k, v) => { st.set(k, String(v)); },
      removeItem: (k) => { st.delete(k); },
    },
    navigator: {
      get userAgent() { return String(lieu().ua || ''); },
      credentials: { get: (o) => webauthn('get', o), create: (o) => webauthn('create', o) },
    },
    window: {
      get location() { return { hash: '', hostname: String(lieu().hostname || ''), origin: String(lieu().origin || '') }; },
      // la clé d'identification n'est proposée que si un moteur de rendu la possède (pageLieu.cle) et que l'effet existe
      get PublicKeyCredential() { return (lieu().cle && effet('webauthn')) ? function PublicKeyCredential() {} : undefined; },
      sandrizaDesktop: {
        sessionFermee: () => { const f = effet('sessionFermee'); if (f) f(); },
        // présents seulement si la coquille les sert : la page vérifie `d.decompte` avant d'y compter
        get decompte() { const f = effet('decompte'); return f ? (sec) => f(sec) : undefined; },
        get attirerAttention() { const f = effet('attirerAttention'); return f ? () => f() : undefined; },
        // (2026-12-29) la coquille compte l'inactivité elle-même : le minuteur de staff.js ne s'arme pas (deux horloges, une seule arrêtée par « Rester connecté »)
        get compteInactivite() { return !!effet('compteInactivite'); },
        // staff.js connexionOuvrir : la connexion réussie referme la fenêtre de connexion (la coquille)
        get fermerConnexion() { const f = effet('fermerConnexion'); return f ? () => f() : undefined; },
        get poste() { return String(lieu().poste || ''); },
      },
      addEventListener: rien, removeEventListener: rien, close: rien,
    },
    location: { get hostname() { return String(lieu().hostname || ''); }, hash: '' },
    /* LE TÉMOIN DE SESSION (staff.js setSession / logout : document.cookie = 'elg_adm=…') : les relais du serveur
       (launch_toggle, ia-texte-proxy, fal-proxy, carrier-proxy, adm-*) l'exigent. Sans page, l'écriture va à l'effet
       « cookie » — la coquille le pose dans la session HTTP de l'application (liste blanche : elg_adm seul). */
    document: { getElementById: () => null, querySelectorAll: () => [], addEventListener: rien, removeEventListener: rien, activeElement: null,
      get cookie() { return ''; }, set cookie(v) { const f = effet('cookie'); if (f) { try { Promise.resolve(f(String(v || ''))).catch(() => {}); } catch (e) {} } },
      head: { appendChild: rien }, createElement: () => ({ setAttribute: rien, appendChild: rien, style: {} }) },
    App: { render: rien, chargement: rien },
    // les minuteries répétées de la page (le compte à rebours du code) : elles ne retiennent pas l'application ouverte
    setInterval: (fn, ms) => { const t = global.setInterval(fn, ms); if (t && t.unref) t.unref(); return t; },
    // staff.js : ce qui tient à la PAGE — les modules d'administration n'ont pas d'objet sans page.
    staffNatif: {
      _loadGatedAdminModules: async () => {},
    },
    QR: require('../qr'),
  };
}, { sansSession: true });
// la frontière des octets, pour le banc de la clé native (tools/banc-webauthn-natif.js)
// ⚠ NON ÉNUMÉRABLE : chaque propriété énumérable du domaine est enregistrée comme une OPÉRATION (index.js)
Object.defineProperty(module.exports, '__frontiere', { value: { enB64, deB64 }, enumerable: false });
