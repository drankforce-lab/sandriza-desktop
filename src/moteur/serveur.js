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

/* ══ L'OMBRE : ce que le SERVEUR a donné à ce poste (2026-12-22, audit multi-poste) ════════════════════════════════
   Chaque écriture part avec sa `base` — la version que le serveur avait livrée : il fusionne alors champ par champ au lieu
   d'écraser le travail d'un collègue, refuse un champ changé des deux côtés, et ne fait pas renaître une fiche supprimée
   (lib-fusion.php). UN seul endroit pour toutes les écritures de l'application.
     · livrée par fetch_all, products_fetch_full, admin_private_config / config_relire, staff_fetch_full, le suivi en direct
       (lock_list) et la réponse de chaque écriture ;
     · la version retenue pour une fenêtre est celle qu'elle a LUE (sa dernière opération de lecture) : un formulaire ouvert
       avant qu'un collègue enregistre ne remet pas l'ancienne valeur des champs qu'il n'a pas touchés ;
     · deux écritures de la même fiche partent l'une APRÈS l'autre, jamais croisées.
   Rien n'est écrit sur le disque ; vidée à la fin de la session. */
const { AsyncLocalStorage } = require('async_hooks');
const AUTEUR = require('./auteur');
const fil = new AsyncLocalStorage();
const TABLES_SUIVIES = ['users', 'products', 'orders', 'invoices'];
const SANS_BASE = new Set(['audit_logs', 'nl_logs', 'print_log', 'promo_print_log', 'chat_sessions']);
const VERSIONS = 5;
const txt = (v) => (typeof v === 'string' ? v : JSON.stringify(v === undefined ? null : v));
const lireJ = (s) => { try { return JSON.parse(s); } catch (e) { return undefined; } };
class Ombre {
  constructor() { this.vider(); }
  vider() { this.v = new Map(); this.connues = new Set(); this.files = new Map(); this.retenues = new WeakMap(); this.fenetres = new Map(); this.lues = new Map(); this.miennes = new Set(); }
  /* une version : { t, s (texte), o (lu à la demande) } ; s === null : l'entrée n'existe pas (retirée) */
  poser(cle, valeur) {
    const s = valeur === null || valeur === undefined ? null : txt(valeur);
    const l = this.v.get(cle) || [];
    if (l.length && l[l.length - 1].s === s) return;
    l.push({ t: Date.now(), s });
    if (l.length > VERSIONS) l.shift();
    this.v.set(cle, l);
  }
  derniere(cle) { const l = this.v.get(cle); return l && l.length ? l[l.length - 1] : null; }
  /* la version que la fenêtre courante avait sous les yeux ; sinon la dernière livrée */
  vue(cle) {
    const l = this.v.get(cle); if (!l || !l.length) return null;
    const c = fil.getStore();
    // la même opération a déjà écrit cette fiche : son objet part de ce qu'ELLE a envoyé, pas de ce que le serveur y a ajouté
    if (c && c.miens && c.miens.has(cle)) return c.miens.get(cle);
    const t = c && c.fenetre ? this.lues.get(c.fenetre) : 0;
    if (!t) return l[l.length - 1];
    const w = this.fenetres.get(c.fenetre + '|' + cle);
    let r = l[0]; for (const x of l) if (x.t <= t) r = x;
    return (w && w.t >= r.t) ? w : r;
  }
  /* une fiche retirée : par nous (la remettre est permis), ou par un collègue (la base reste celle d'avant : le serveur refuse) */
  avantRetrait(cle) {
    if (this.miennes.has(cle)) return null;
    const l = (this.v.get(cle) || []).filter((x) => x.s !== null); return l.length ? l[l.length - 1] : null;
  }
  /* une clé de configuration : gardée entière ; ses entrées (à id) se lisent dedans */
  config(cle, valeur) { this.connues.add(cle); this.poser('c|' + cle, valeur); }
  liste(cle, sous) {
    const x = this.vue('c|' + cle); if (!x) return this.connues.has(cle) ? [] : undefined;
    if (x.o === undefined) x.o = x.s === null ? [] : lireJ(x.s);
    let o = x.o; if (typeof o === 'string') o = lireJ(o);
    if (sous) o = o && o[sous];
    return o === undefined || o === null ? [] : o;
  }
  entree(cle, id, sous) {
    const propre = this.vue('e|' + cle + '|' + (sous || '') + '|' + id), bloc = this.vue('c|' + cle);
    if (propre && (!bloc || propre.t >= bloc.t)) { const x = propre.s === null ? this.avantRetrait('e|' + cle + '|' + (sous || '') + '|' + id) : propre; return x ? lireJ(x.s) : null; }
    const l = this.liste(cle, sous); if (l === undefined) return undefined;
    const e = Array.isArray(l) ? l.find((x) => x && String(x.id) === String(id)) : (l && typeof l === 'object' ? l[id] : undefined);
    return e === undefined ? null : e;
  }
  /** Ce qu'une réponse du serveur apprend. */
  livrer(op, p, j) {
    if (!j || typeof j !== 'object') return;
    if (op === 'fetch_all' && Array.isArray(j.results)) {
      const R = (i) => ((((j.results[i] || {}).response || {}).result || {}).rows) || null;
      const c = (x) => (x && x.value !== undefined ? x.value : x);
      [...TABLES_SUIVIES.map((t, i) => [t, 7 + i]), ['refunds', 15], ['store_credits', 16]].forEach(([t, i]) => (R(i) || []).forEach((l) => {
        const s = c(l[0]), o = lireJ(s); if (o && o.id) this.poser('t|' + t + '|' + o.id, s);
      }));
      (R(12) || []).forEach((l) => { if (c(l[1]) != null) this.config(c(l[0]), c(l[1])); });
    } else if (op === 'products_fetch_full') (Array.isArray(j.products) ? j.products : []).forEach((o) => { if (o && o.id) this.poser('t|products|' + o.id, o); });
    else if ((op === 'admin_private_config' || op === 'config_relire') && j.config) {
      Object.keys(j.config).forEach((k) => this.config(k, j.config[k]));
      if (op === 'config_relire') (p.cles || []).forEach((k) => { if (!(k in j.config) && !(j.retenues || []).includes(k) && this.connues.has(k)) this.config(k, null); });
    } else if (op === 'staff_fetch_full' && Array.isArray(j.staff)) this.config('staff_users', j.staff);
    else if (op === 'lock_list') (j.changes || []).forEach((e) => {
      if (e.kind === 'tbl') this.poser('t|' + e.name + '|' + e.id, e.op === 'remove' ? null : e.itemRaw);
      else if (e.kind === 'cfg') this.poser('e|' + e.name + '||' + e.id, e.op === 'remove' ? null : e.item);
    });
    else if (op === 'stock_ajuster' && j.ok && j.stock && p.productId) this.retoucher('t|products|' + p.productId, { stock: j.stock });
  }
  retoucher(cle, champs) {
    const d = this.derniere(cle); if (!d || d.s === null) return;
    const o = Object.assign({}, lireJ(d.s), champs); this.poser(cle, o);
  }
  /** Ce qu'écrit une opération : { cle (son rang dans la file), base (undefined : le serveur fait comme avant), moi, apres(j) }. */
  ecriture(op, p) {
    p = p || {};
    if (op === 'upsert' && p.table && p.id) {
      const cle = 't|' + p.table + '|' + p.id, moi = lireJ(txt(p.data));
      const base = () => {
        if (p.creer || (p.expect && Object.keys(p.expect).length)) return undefined;
        let x = this.vue(cle); if (x && x.s === null) x = this.avantRetrait(cle);
        return x ? lireJ(x.s) : undefined;
      };
      return { cle, base, apres: (j) => {
        const f = (j && j.fusion) || {}; let o;
        if (p.patch) { const d = this.derniere(cle); o = d && d.s !== null ? Object.assign({}, lireJ(d.s), moi, f) : null; } else o = Object.assign({}, moi, f);
        if (o) { this.poser(cle, o); this.mien(cle, p.patch ? Object.assign({}, (this.vue(cle) || {}).s ? lireJ(this.vue(cle).s) : {}, moi) : moi); }
      } };
    }
    if (op === 'remove' && p.table && p.id) { const cle = 't|' + p.table + '|' + p.id; return { cle, apres: () => this.retiree(cle) }; }
    if ((op === 'config_list_upsert' && p.key && p.item && p.item.id != null) || (op === 'config_entree' && p.key && p.id != null)) {
      const id = op === 'config_entree' ? p.id : p.item.id, moi = op === 'config_entree' ? (p.valeur === undefined ? null : p.valeur) : p.item;
      const sous = p.sous || (p.key === 'blacklist' ? 'entries' : ''), cle = 'e|' + p.key + '|' + sous + '|' + id;
      return { cle, base: () => (SANS_BASE.has(p.key) || moi === null || (moi && moi._attendu !== undefined) ? undefined : this.entree(p.key, id, sous)),
        apres: (j) => { const n = moi && typeof moi === 'object' && !Array.isArray(moi) ? Object.assign({}, moi, j && j.code ? { code: j.code } : {}) : moi;
          if (n && n._partiel) return; if (n && typeof n === 'object') delete n._attendu;
          this.poser(cle, j && j.fusion !== undefined ? j.fusion : n); this.mien(cle, n); } };
    }
    if (op === 'config_list_remove' && p.key && p.id != null) { const cle = 'e|' + p.key + '||' + p.id; return { cle, apres: () => this.retiree(cle) }; }
    if (op === 'set_config' && p.key) {
      const cle = 'c|' + p.key;
      return { cle, base: () => { const x = this.vue(cle); return x && x.s !== null ? x.s : undefined; },
        apres: (j) => { this.config(p.key, j && j.fusion !== undefined ? j.fusion : txt(p.value)); this.mien(cle, txt(p.value)); } };
    }
    return null;
  }
  /* ce que CETTE fenêtre vient d'enregistrer : la base de son prochain enregistrement (ses champs, pas ceux d'un collègue) */
  mien(cle, valeur) {
    const c = fil.getStore(); if (!c) return;
    const x = { t: Date.now(), s: valeur === null || valeur === undefined ? null : txt(valeur) };
    if (c.miens) c.miens.set(cle, x);
    if (c.fenetre && this.lues.get(c.fenetre)) this.fenetres.set(c.fenetre + '|' + cle, x);
  }
  /* retirée par nous : ni l'opération ni la fenêtre n'en gardent une version */
  retiree(cle) { this.miennes.add(cle); this.poser(cle, null); const c = fil.getStore(); if (c && c.miens) c.miens.delete(cle); if (c && c.fenetre) this.fenetres.delete(c.fenetre + '|' + cle); }
  /** La fenêtre vient de relire ses données : elle voit les dernières versions. */
  relu(fenetre) { if (!fenetre) return; this.lues.set(fenetre, Date.now()); for (const k of this.fenetres.keys()) if (k.startsWith(fenetre + '|')) this.fenetres.delete(k); }
  /** Une écriture : à son tour (celle d'avant sur la même fiche est revenue), avec sa base. */
  async passer(op, p, envoyer) {
    const e = this.ecriture(op, p);
    if (!e) { const j = await envoyer(p); this.livrer(op, p || {}, j); return j; }
    const avant = this.files.get(e.cle); let finir; const moi = new Promise((r) => { finir = r; });
    this.files.set(e.cle, moi);
    try {
      if (avant) await Promise.race([avant, new Promise((r) => { const t = setTimeout(r, 20000); if (t.unref) t.unref(); })]);
      // un second essai du même envoi garde la base du premier : sinon il écraserait ce que le refus vient de protéger
      let base = p && this.retenues.has(p) ? this.retenues.get(p) : (e.base ? e.base() : undefined);
      if (p && e.base) this.retenues.set(p, base);
      const corps = base === undefined ? p : Object.assign({}, p, { base });
      let j;
      try { j = await envoyer(corps); }
      catch (x) {
        const d = (x && x.data) || {};
        // devancé à l'instant même (aucun champ nommé) : le serveur relit et refusionne
        if (x.status === 409 && base !== undefined && d.error === 'conflict' && !d.fusion && !Object.keys(d.current || {}).length) j = await envoyer(corps);
        else { if (x.status === 409 || /supprimee$/.test(String(d.error || ''))) this.refuse(op, p, d, e.cle);
          // un désaccord trouvé par la fusion est un REFUS pour l'appelant (aucun écran ne l'attend) : jamais un « ok » muet
          if (d.fusion) { d.error = 'conflit'; x.message = 'conflit'; }
          throw x; }
      }
      e.apres(j);
      if (j && j.fusion !== undefined && this.surFusion) try { this.surFusion(op, p, j.fusion); } catch (x) {}
      return j;
    } finally { finir(); if (this.files.get(e.cle) === moi) this.files.delete(e.cle); }
  }
  /* un refus rend la valeur rangée : elle entre dans l'ombre ET dans la copie du poste (l'écran montre le vrai) */
  refuse(op, p, d, cle) {
    if (this.surRefus && (d.fusion || /supprimee$/.test(String(d.error || '')))) try { this.surRefus(op, p, d); } catch (x) {}
    if (!d.fusion) return;
    if (op === 'upsert' && d.current) this.retoucher(cle, d.current);
    else if (d.actuel !== undefined) { if (op === 'set_config') this.config(p.key, d.actuel); else this.poser(cle, d.actuel); }
    else return;
    if (this.surFusion) try { this.surFusion(op, p, op === 'upsert' ? d.current : d.actuel); } catch (x) {}
  }
}
const ombre = new Ombre();
/** Exécuter une opération au nom d'une fenêtre. `lecture` : à la fin, la fenêtre voit les dernières versions. */
const auNomDe = (fenetre, lecture, f) => fil.run({ fenetre: fenetre || '', miens: new Map() }, async () => {
  const r = await f(); if (lecture && fenetre) ombre.relu(fenetre); return r;
});

function creer({ base, transport, jeton, acteur, journal, suivi }) {
  const url = (f) => String(base || '') + f;
  const lire = async (res) => { try { return await res.json(); } catch (e) { return null; } };

  async function turso0(op, params) {
    const res = await envoyerDansLOrdre(async () => {
      const corps = Object.assign({ op, session: (await jeton()) || null, actor: (await acteur()) || '' }, params || {});
      if (journal) journal.push({ fichier: 'turso-proxy.php', corps });
      return [url('turso-proxy.php'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps) }];
    }, transport);
    if (!res.ok) {
      const data = await lire(res);
      AUTEUR.noter(data);
      const err = new Error((data && data.error) || ('Turso HTTP ' + res.status));
      err.data = data; err.status = res.status;
      throw err;
    }
    const rep = await res.json();
    AUTEUR.noter(rep);
    return rep;
  }

  // `suivi` (l'application) : les écritures passent par l'ombre ; le banc de parité, lui, compare les envois nus du site
  const turso = suivi ? (op, params) => suivi.passer(op, params, (p) => turso0(op, p)) : turso0;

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

module.exports = { creer, ombre, Ombre, auNomDe };
