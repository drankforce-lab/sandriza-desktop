'use strict';
/* ══ LE SECOURS : QUAND RENDER NE RÉPOND PLUS (2026-11-30, sa décision « A ») ══
   Les clés et les règles restent sur un serveur, jamais sur le poste. Render est le serveur principal ; le MÊME
   conteneur tourne aussi sur Google Cloud Run (Montréal), qui se comporte exactement comme adm.sandriza.com
   (Sandriza : docker-entrypoint.sh, SZ_HOTE_LOGIQUE ; preuve : .github/workflows/secours-verif.yml).
   Ce module DÉCIDE seulement — il ne charge rien : main.js s'en sert au lancement et pendant la séance.

   ⚠ « VIVANT » = LE PHP RÉPOND ET LA BASE EST BRANCHÉE. La sonde envoie une opération qui n'existe pas à
     turso-proxy.php : un serveur en état rend 400 { error: 'unknown_op' }. Une page d'erreur de l'hébergeur (502,
     503, du HTML), un 503 { error: 'jeton_absent' }, un délai dépassé ou une connexion refusée = MORT. Un 200 n'est
     PAS une preuve de vie (une page de maintenance répond 200).
   ⚠ PRODUCTION SEULEMENT : la boutique de test (admtest) n'a pas de secours.
   ⚠ L'ADRESSE DU SECOURS EST BORNÉE : https, sur *.run.app (ou un sous-domaine de sandriza.com) — la clé
     d'application (X-Sandriza-App) part vers cet hôte, elle ne doit jamais partir ailleurs. */

const DEFAUT = '';   // posée quand le service Cloud Run existe (docs/secours-cloudrun.md, étape 8)
const OP_SONDE = 'sonde_secours_op_inexistante';

/** L'adresse du secours, normalisée (« https://hôte/ »), ou '' si absente ou non permise. */
function adresse(brute) {
  const s = String(brute == null ? '' : brute).trim();
  if (!s) return '';
  let u;
  try { u = new URL(s); } catch (e) { return ''; }
  if (u.protocol !== 'https:' || u.username || u.password || u.port) return '';
  const h = u.hostname.toLowerCase();
  const permis = /^[a-z0-9-]+(\.[a-z0-9-]+)*\.run\.app$/.test(h)
    || (/^[a-z0-9-]+(\.[a-z0-9-]+)*\.sandriza\.com$/.test(h) && !['www.sandriza.com', 'adm.sandriza.com', 'admtest.sandriza.com', 'test.sandriza.com'].includes(h));
  if (!permis) return '';
  return 'https://' + h + '/';
}
/** L'adresse configurée : variable ELG_SECOURS_URL, sinon le réglage du poste « secoursUrl », sinon celle du code. */
function configuree(env, reglage) {
  return adresse((env && env.ELG_SECOURS_URL) || reglage || DEFAUT);
}

/** Sonde un serveur : 'vivant' | 'mort', avec la raison. `chercher` = fetch (net.fetch d'Electron en vrai). */
async function sonder(base, chercher, delaiMs = 6000) {
  if (!base) return { etat: 'mort', raison: 'sans_adresse' };
  const ctl = new AbortController();
  const minuteur = setTimeout(() => ctl.abort(), delaiMs);
  try {
    const r = await chercher(base + 'turso-proxy.php', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ op: OP_SONDE }),
      signal: ctl.signal, cache: 'no-store',
    });
    let j = null;
    try { j = JSON.parse(await r.text()); } catch (e) { /* pas du JSON : page d'erreur */ }
    if (r.status === 400 && j && j.error === 'unknown_op') return { etat: 'vivant', raison: 'ok' };
    return { etat: 'mort', raison: 'http_' + r.status + (j && j.error ? '_' + j.error : '') };
  } catch (e) {
    return { etat: 'mort', raison: (e && e.name === 'AbortError') ? 'delai' : 'reseau' };
  } finally { clearTimeout(minuteur); }
}

/** Le serveur à utiliser : { base, mode: 'principal'|'secours', raison }.
    Principal vivant → principal. Sinon secours vivant → secours. Sinon principal (l'écran d'erreur habituel). */
async function choisir({ principal, secours, chercher, delaiMs }) {
  if (!secours) return { base: principal, mode: 'principal', raison: 'sans_secours' };
  const p = await sonder(principal, chercher, delaiMs);
  if (p.etat === 'vivant') return { base: principal, mode: 'principal', raison: 'ok' };
  const s = await sonder(secours, chercher, delaiMs);
  if (s.etat === 'vivant') return { base: secours, mode: 'secours', raison: 'principal_' + p.raison };
  return { base: principal, mode: 'principal', raison: 'tous_morts:' + p.raison + '/' + s.raison };
}

/* PENDANT LA SÉANCE : on ne bascule pas sur un hoquet. Il faut DEUX sondes mortes d'affilée du principal (et un secours
   vivant) pour partir ; DEUX sondes vivantes d'affilée du principal pour revenir. */
function suiveur() {
  let mortsDeSuite = 0, vivantsDeSuite = 0;
  return {
    /** Rend 'partir' | 'revenir' | null selon le mode courant et la dernière sonde du principal. */
    noter(mode, etatPrincipal, secoursVivant) {
      if (etatPrincipal === 'vivant') { vivantsDeSuite++; mortsDeSuite = 0; } else { mortsDeSuite++; vivantsDeSuite = 0; }
      if (mode === 'principal' && mortsDeSuite >= 2 && secoursVivant) { mortsDeSuite = 0; return 'partir'; }
      if (mode === 'secours' && vivantsDeSuite >= 2) { vivantsDeSuite = 0; return 'revenir'; }
      return null;
    },
  };
}

module.exports = { adresse, configuree, sonder, choisir, suiveur, OP_SONDE };
