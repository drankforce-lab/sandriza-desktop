'use strict';
/* ══ LE CONTEXTE DU MOTEUR DANS L'APPLICATION ══
   Ce que reçoit chaque opération native (`ctx`). PENDANT LA MIGRATION, la session et les droits de la personne vivent
   encore dans la page du site (sa connexion n'est pas encore migrée — étape 6 du plan) : on les y LIT, en lecture seule,
   avec un court cache. À l'étape 6, le moteur gardera lui-même la session ; seules ces deux fonctions changeront.
   ⚠ Les appels au serveur, eux, ne passent PAS par la page : ils partent d'ici, avec la session réseau de la page (ses
   témoins), vers le même serveur (production ou boutique de test, selon appUrl()). */
const serveur = require('./serveur');

function creer({ siteWC, appUrl }) {
  let cache = { t: 0, s: null, perms: new Map() };
  const lirePage = async (code) => {
    const wc = siteWC(); if (!wc) return null;
    try { return await wc.executeJavaScript(code, true); } catch (e) { return null; }
  };
  const session = async () => {
    if (Date.now() - cache.t < 5000) return cache.s;
    const s = await lirePage('(function(){try{return (typeof Staff!=="undefined"&&Staff.getSession)?Staff.getSession():null}catch(e){return null}})()');
    cache = { t: Date.now(), s: s || null, perms: new Map() };
    return cache.s;
  };
  const droit = async (perm) => {
    await session();
    if (cache.perms.has(perm)) return cache.perms.get(perm);
    const v = await lirePage('(function(){try{if(typeof Staff==="undefined"||!Staff.can)return true;return !!Staff.can(' + JSON.stringify(String(perm)) + ')}catch(e){return false}})()');
    cache.perms.set(perm, v === true);
    return v === true;
  };
  const jeton = async () => {
    const s = await session();
    if (s && s.token) return s.token;
    // le jeton « en attente » (MFA pas fini) et la session cliente : même ordre que data.js (_currentSessionToken)
    return await lirePage('(function(){try{var p=sessionStorage.getItem("elg_staff_pending_token");if(p)return p;var c=JSON.parse(localStorage.getItem("elg_session"));return c&&c.token||null}catch(e){return null}})()');
  };
  const acteur = async () => (await lirePage('(function(){try{var s=(typeof Staff!=="undefined"&&Staff.getCurrentStaff)?Staff.getCurrentStaff():null;if(!s)return "";var n=((s.firstName||"")+" "+(s.lastName||"")).trim();return n||s.email||""}catch(e){return ""}})()')) || '';
  const transport = (url, init) => { const wc = siteWC(); return (wc ? wc.session.fetch(url, init) : fetch(url, init)); };
  const base = () => { try { return new URL(appUrl()).origin + '/'; } catch (e) { return 'https://adm.sandriza.com/'; } };
  const srv = () => serveur.creer({ base: base(), transport, jeton, acteur });
  return {
    session, droit, jeton,
    // L'heure et le hasard passent TOUJOURS par ici (le banc de parité les fige des deux côtés).
    maintenant: () => Date.now(), aleatoire: Math.random,
    turso: (op, params) => srv().turso(op, params),
    post: (fichier, corps) => srv().post(fichier, corps),
    // Tant que des opérations vivent dans la page, son miroir local doit voir nos écritures.
    siteRafraichir: async () => { await lirePage('(function(){try{if(typeof TursoDB!=="undefined"&&TursoDB.fetchAll)TursoDB.fetchAll();}catch(e){}})()'); },
  };
}

module.exports = { creer };
