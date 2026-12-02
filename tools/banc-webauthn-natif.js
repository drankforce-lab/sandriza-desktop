'use strict';
/* Banc de la CLÉ D'IDENTIFICATION en mode natif (étape 8.3) — l'aller-retour des OCTETS à travers la frontière, sans
   navigateur : le domaine (domaines/connexion.js) sérialise les options, le code de page de main.js (_JS_WEBAUTHN, lu
   TEL QUEL dans le fichier) les rend en octets, appelle un FAUX navigator.credentials, et resérialise la réponse ; le
   domaine la relit en ArrayBuffer. Un octet perdu, un champ oublié, une erreur avalée : une faute.
     node tools/banc-webauthn-natif.js */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

let fautes = 0;
const acte = (nom, ok) => { console.log((ok ? '  ✓ ' : '  ✗ ') + nom); if (!ok) fautes++; };

const main = fs.readFileSync(path.join(__dirname, '..', 'src', 'main.js'), 'utf8');
// \r? : le job windows de Construire récupère les fichiers en fins de ligne Windows (le poste : Unix)
const m = main.match(/const _JS_WEBAUTHN = ([\s\S]*?);\r?\nconst webauthnNatif/);
if (!m) { console.log('✗ _JS_WEBAUTHN introuvable dans main.js'); process.exit(1); }
const SRC = eval(m[1]);   // la chaîne telle que main.js la construit

// le domaine : ses deux fonctions de frontière, et l'appel complet par son environnement
const D = require('../src/moteur/domaines/connexion');
const octets = (n, d) => { const u = new Uint8Array(n); for (let i = 0; i < n; i++) u[i] = (i * 37 + d) & 255; return u; };

async function page(genre, o, credentials) {
  const ctx = vm.createContext({ navigator: { credentials }, atob: (s) => Buffer.from(s, 'base64').toString('binary'),
    btoa: (s) => Buffer.from(s, 'binary').toString('base64'), Uint8Array, Object, Array, String, JSON });
  const f = vm.runInContext(SRC, ctx);
  return JSON.parse(JSON.stringify(await f(genre, o)));
}

(async () => {
  // la sérialisation du domaine (enB64), exposée par l'effet : on la reprend par le module lui-même
  const env = D.__frontiere || null;
  const enB64 = env ? env.enB64 : null, deB64 = env ? env.deB64 : null;
  acte('le domaine expose sa frontière (enB64 / deB64)', !!(enB64 && deB64));
  if (!enB64) { console.log('✗ CLÉ NATIVE : ' + fautes + ' faute(s)'); process.exit(1); }

  const defi = octets(32, 1), idCle = octets(64, 2);
  let recu = null;
  const cred = {
    get: async (o) => { recu = o; return { id: 'cle-1', type: 'public-key', rawId: idCle.buffer.slice(0), authenticatorAttachment: 'platform',
      response: { clientDataJSON: octets(120, 3).buffer, authenticatorData: octets(37, 4).buffer, signature: octets(70, 5).buffer, userHandle: octets(16, 6).buffer } }; },
    create: async (o) => { recu = o; return { id: 'cle-2', type: 'public-key', rawId: idCle.buffer.slice(0), authenticatorAttachment: 'platform',
      response: { clientDataJSON: octets(120, 7).buffer, attestationObject: octets(300, 8).buffer, getTransports: () => ['internal', 'hybrid'] } }; },
  };
  const opts = { publicKey: { challenge: defi, rpId: 'sandriza.com', allowCredentials: [{ type: 'public-key', id: idCle }], timeout: 60000 } };
  const r = await page('get', enB64(opts), cred);
  acte('les options arrivent à la page en OCTETS (défi et clé permise)', recu && recu.publicKey.challenge instanceof Uint8Array
    && Buffer.compare(Buffer.from(recu.publicKey.challenge), Buffer.from(defi)) === 0
    && Buffer.compare(Buffer.from(recu.publicKey.allowCredentials[0].id), Buffer.from(idCle)) === 0 && recu.publicKey.rpId === 'sandriza.com');
  const c = deB64(r.credential);
  const eq = (ab, u) => ab instanceof ArrayBuffer && Buffer.compare(Buffer.from(new Uint8Array(ab)), Buffer.from(u)) === 0;
  acte('la réponse revient en ArrayBuffer, octet pour octet', eq(c.rawId, idCle) && eq(c.response.clientDataJSON, octets(120, 3))
    && eq(c.response.authenticatorData, octets(37, 4)) && eq(c.response.signature, octets(70, 5)) && eq(c.response.userHandle, octets(16, 6)));
  acte('l’attache (« platform ») est gardée', c.authenticatorAttachment === 'platform');

  const r2 = await page('create', enB64({ publicKey: { challenge: defi, user: { id: octets(16, 9), name: 'bobby' } } }), cred);
  const c2 = deB64(r2.credential);
  acte('création : l’attestation revient entière', eq(c2.response.attestationObject, octets(300, 8)));
  acte('création : les transports sont gardés', JSON.stringify(c2.response.transports) === '["internal","hybrid"]');

  const refus = await page('get', enB64(opts), { get: async () => { const e = new Error('The operation either timed out or was not allowed.'); e.name = 'NotAllowedError'; throw e; } });
  acte('un refus (Windows Hello annulé) revient avec son NOM, jamais avalé', refus.erreur && refus.erreur.name === 'NotAllowedError' && !refus.credential);

  console.log(fautes ? '✗ CLÉ NATIVE : ' + fautes + ' faute(s)' : '✓ CLÉ NATIVE : tous les actes tiennent');
  process.exit(fautes ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
