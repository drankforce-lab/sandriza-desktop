'use strict';
/* ══ LA LIAISON DIRECTE AVEC LE SERVEUR (moteur natif) ══════════════════════════════════════════════════════════════
   Reprend À L'IDENTIQUE la forme d'appel du site (assets/js/data.js, `call`) : POST JSON vers turso-proxy.php avec
   { op, session, actor, ...params } ; une réponse non 2xx LÈVE une erreur qui garde le corps du refus (err.data) et le
   code (err.status) — les opérations du site en tirent leurs motifs, les nôtres aussi.
   Le TRANSPORT est injecté : dans l'application, la session de la page du site (ses témoins : la porte IP de la
   boutique de test) ; au banc de parité, le faux serveur. */

function creer({ base, transport, jeton, acteur, journal }) {
  const url = (f) => String(base || '') + f;
  const lire = async (res) => { try { return await res.json(); } catch (e) { return null; } };

  async function turso(op, params) {
    const corps = Object.assign({ op, session: (await jeton()) || null, actor: (await acteur()) || '' }, params || {});
    if (journal) journal.push({ fichier: 'turso-proxy.php', corps });
    const res = await transport(url('turso-proxy.php'), {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps),
    });
    if (!res.ok) {
      const data = await lire(res);
      const err = new Error((data && data.error) || ('Turso HTTP ' + res.status));
      err.data = data; err.status = res.status;
      throw err;
    }
    return res.json();
  }

  /** Un autre point PHP (fal-proxy, tnb-proxy, r2-upload…) : rend { ok HTTP, status, json }. */
  async function post(fichier, corps) {
    if (journal) journal.push({ fichier, corps });
    const res = await transport(url(fichier), {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify(corps || {}),
    });
    return { httpOk: res.ok, status: res.status, json: await lire(res) };
  }

  return { turso, post };
}

module.exports = { creer };
