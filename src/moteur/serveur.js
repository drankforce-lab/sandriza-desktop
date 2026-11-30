'use strict';
/* ══ LA LIAISON DIRECTE AVEC LE SERVEUR (moteur natif) ══════════════════════════════════════════════════════════════
   Reprend À L'IDENTIQUE la forme d'appel du site (assets/js/data.js, `call`) : POST JSON vers turso-proxy.php avec
   { op, session, actor, ...params } ; une réponse non 2xx LÈVE une erreur qui garde le corps du refus (err.data) et le
   code (err.status) — les opérations du site en tirent leurs motifs, les nôtres aussi.
   Le TRANSPORT est injecté : dans l'application, la session de la page du site (ses témoins : la porte IP de la
   boutique de test) ; au banc de parité, le faux serveur. */

/* L'ORDRE DES DEMANDES (relevé par le banc le 2026-11-29) : sur le site, une requête part DÈS qu'elle est demandée (fetch est
   appelé sans attendre). Ici, le jeton et le nom se lisent d'abord : une requête demandée plus tard pouvait doubler une plus
   ancienne (l'effacement d'une photo orpheline avant l'historique). Chaque demande prend donc son RANG à l'appel, et ne part
   qu'après celles d'avant — partagé par toutes les liaisons (contexte.js en crée une par appel). */
let precedente = Promise.resolve();
function envoyerDansLOrdre(preparer, transport) {
  const avant = precedente; let liberer; precedente = new Promise((r) => { liberer = r; });
  const prep = preparer();
  return (async () => {
    let p;
    // une demande dont la préparation ne finit jamais (jeton d'une session fermée) ne doit pas bloquer les suivantes : 2 s au plus
    try { const [url, init] = await prep; await Promise.race([avant, new Promise((r) => { const t = setTimeout(r, 2000); if (t.unref) t.unref(); })]); p = transport(url, init); }
    finally { liberer(); }
    return p;
  })();
}

function creer({ base, transport, jeton, acteur, journal }) {
  const url = (f) => String(base || '') + f;
  const lire = async (res) => { try { return await res.json(); } catch (e) { return null; } };

  async function turso(op, params) {
    const res = await envoyerDansLOrdre(async () => {
      const corps = Object.assign({ op, session: (await jeton()) || null, actor: (await acteur()) || '' }, params || {});
      if (journal) journal.push({ fichier: 'turso-proxy.php', corps });
      return [url('turso-proxy.php'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps) }];
    }, transport);
    if (!res.ok) {
      const data = await lire(res);
      const err = new Error((data && data.error) || ('Turso HTTP ' + res.status));
      err.data = data; err.status = res.status;
      throw err;
    }
    return res.json();
  }

  /** Un autre point PHP (fal-proxy, tnb-proxy, r2-upload…) : rend { httpOk, status, json, illisible }. */
  /* Un champ du corps peut être une PROMESSE (le jeton de session, lu de façon asynchrone) : la demande prend son RANG à
     l'appel, comme le fetch du site, et le champ se résout ensuite — l'ordre des envois reste celui des appels. */
  const resoudre = async (c) => {
    if (!c || typeof c !== 'object') return c;
    const o = {};
    for (const k of Object.keys(c)) o[k] = (c[k] && typeof c[k].then === 'function') ? await c[k] : c[k];
    return o;
  };
  async function post(fichier, corps) {
    const res = await envoyerDansLOrdre(async () => {
      const c = await resoudre(corps);
      if (journal) journal.push({ fichier, corps: c });
      return [url(fichier), { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify(c || {}) }];
    }, transport);
    // `illisible` : le corps n'était pas du JSON (le site distingue `await r.json()` qui lève de la valeur JSON null)
    let json = null, illisible = false;
    try { json = await res.json(); } catch (e) { illisible = true; }
    return { httpOk: res.ok, status: res.status, json, illisible };
  }

  /** Une LECTURE publique (cabine-vitrine.php…) : GET, sans témoins, sans cache — comme fetch(…, { credentials: 'omit',
      cache: 'no-store' }) du site. Rend { httpOk, status, json, illisible }. */
  async function get(fichier) {
    const res = await envoyerDansLOrdre(async () => {
      if (journal) journal.push({ fichier, corps: {} });
      return [url(fichier), { method: 'GET', credentials: 'omit', cache: 'no-store' }];
    }, transport);
    let json = null, illisible = false;
    try { json = await res.json(); } catch (e) { illisible = true; }
    return { httpOk: res.ok, status: res.status, json, illisible };
  }

  /** Un appel BRUT, comme un fetch du site vers un relais de transporteur (carrier-proxy, fedex-proxy) : la méthode, les
      EN-TÊTES (dont les gardes X-SZ-* : commande, prix affiché, cotation, remplacement) et le corps tels quels (XML ou
      JSON) ; rend { ok, status, texte }. `delai` (ms) : au-delà, l'appel lève une AbortError (le délai du site). */
  async function brut(chemin, init, delai) {
    const i = Object.assign({ method: 'GET' }, init || {});
    const appel = envoyerDansLOrdre(async () => {
      if (journal) { let c = {}; try { c = JSON.parse(i.body || '{}'); } catch (e) {} journal.push({ fichier: String(chemin).split('?')[0], corps: c }); }
      return [url(String(chemin).replace(/^\//, '')), Object.assign({ credentials: 'include' }, i)];
    }, transport);
    let res;
    if (delai) {
      let t; const lim = new Promise((_, rej) => { t = setTimeout(() => { const e = new Error('The user aborted a request.'); e.name = 'AbortError'; rej(e); }, delai); if (t.unref) t.unref(); });
      try { res = await Promise.race([appel, lim]); } finally { clearTimeout(t); }
    } else res = await appel;
    const texte = await res.text();
    return { ok: res.ok, status: res.status, texte };
  }

  return { turso, post, get, brut };
}

module.exports = { creer };
