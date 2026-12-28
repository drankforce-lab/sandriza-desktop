#!/usr/bin/env node
'use strict';

/*
 * LA PUBLICATION SE LIT — BANC (2026-11-28)
 * =============================================================================
 * SA CAPTURE : « Photothèque — 1 champ modifié », et sous VALEUR un bloc de JSON brut
 * ([{"bgKey":"","code":"PH-000001","empreinte":"54c3…). SA DEMANDE : « revois chaque code que la
 * Publication peut recevoir et assure-toi que ce soit compréhensible et clair ».
 *
 * Ce banc garde trois choses, sans navigateur (l'exécuteur de page de tools/executer-page.js) :
 *   1. LE DESSIN. Le cas « réglages lisibles » de reponses-fenetres.js est dessiné ; on y exige les mots
 *      (éléments nommés, « 1 ajouté · 1 retiré · 1 modifié », Activé/Désactivé, le résumé technique) et on y
 *      REFUSE ce qui ne se lit pas : un morceau de JSON, une empreinte, une clé de stockage, un identifiant
 *      interne, une date ISO crue.
 *   2. LES NOMS. Chaque réglage publiable (BT_CFG_REGLAGES du site) a son nom dans la fenêtre (CLES) et sa
 *      forme au serveur (BT_CFG_FORMES) — une clé ajoutée au motif sans eux fait échouer ce banc. Le site
 *      est lu à côté (../Sandriza) ou dans SZ_SITE ; absent (un runner), cette partie le DIT et passe.
 *   3. LA PANNE PROVOQUÉE. Le contrôle des noms est rejoué sur un motif auquel on ajoute une clé inventée :
 *      il DOIT la signaler. Un contrôle qu'on n'a pas essayé de tromper ne prouve rien.
 *
 *   node tools/banc-publication-lisible.js
 */

const fs = require('fs');
const path = require('path');
const { executerPage } = require('./executer-page.js');
const JEU = require('./reponses-fenetres.js');

const RACINE = path.join(__dirname, '..');
let fautes = 0;
const dire = (ok, t) => { if (!ok) fautes++; console.log((ok ? '  OK   ' : '  ECHEC ') + t); };

/* ── 1. le dessin ── */
async function dessin() {
  const { pageSynchro } = require(path.join(RACINE, 'src', 'fenetres', 'synchro.js'));
  const cas = (JEU['synchro.js'] || []).filter((c) => /lisibles/.test(c.nom))[0];
  if (!cas) { dire(false, 'le cas « réglages lisibles » manque dans tools/reponses-fenetres.js'); return; }
  const pc = String(pageSynchro());
  const a = pc.indexOf('<script>'), b = pc.indexOf('</script>');
  // (2026-12-28) le détail ne montre qu'UN changement à la fois : la page est dessinée une fois par élément
  let html = '';
  const an = cas.reponses['config:bt:sync'];
  for (const lot of [an.elements].concat(an.elements.map((e) => [e]))) {
    const ex = await executerPage(pc.slice(a + 8, b), Object.assign({}, cas.reponses, { 'config:bt:sync': Object.assign({}, an, { elements: lot }) }), {});
    if (ex.fautes.length) { dire(false, 'la fenêtre meurt à l’exécution : ' + ex.fautes.join(' | ')); return; }
    html += String(ex.html || '');
  }
  if (process.env.SZ_VOIR) fs.writeFileSync(process.env.SZ_VOIR, html);
  const exige = [
    ['Promotions', 'le nom du réglage'], ['1 ajouté · 1 retiré · 1 modifié', 'le résumé d’une liste'],
    ['Noël en rouge', 'l’élément ajouté, nommé'], ['Vieille vente', 'l’élément retiré, nommé'], ['Hiver 30 %', 'l’élément modifié, nommé'],
    ['Activé', 'un interrupteur en mots'], ['Désactivé', 'un interrupteur en mots'], ['Montant fixe', 'une valeur codée en mots (discountType)'],
    ['Changement technique sans effet visible', 'un changement seulement technique, dit comme tel'],
    ['Livraison gratuite dès (Canada)', 'un champ de réglage nommé'], ['Ancienne → nouvelle valeur', 'une valeur simple, avant → après'],
    ['Cabine fermée', 'la valeur d’un réglage entier, en mots'], ['produits aux recommandations modifiées', 'une table produit → produits, comptée'],
    ['Données techniques', 'la vue brute, étiquetée'],
    ['Prix de vente inférieur au coût.', 'l’alerte du contrôle, en phrase'], ['Photos par couleur', 'un champ de produit nommé'],
  ];
  for (const [t, quoi] of exige) dire(html.indexOf(t) >= 0, quoi + ' — « ' + t + ' »');
  const interdit = [
    [/\{&quot;|\{"|\[\{/, 'un morceau de JSON'], [/empreinte/i, 'une empreinte'], [/bgKey/, 'une clé de stockage'],
    [/54c3aa|99ff00/, 'une valeur d’empreinte'], [/\bp_walla\b|\bp_franklin\b/, 'un identifiant interne de produit'],
    [/2026-11-28T|2026-12-24|2027-01-05|2026-12-01/, 'une date ISO crue'], [/>\(valeur\)<|>\(fiche\)</, 'un nom de champ technique'],
    [/>freeThreshold<|>discountType<|>endDate</, 'un nom de champ de base de données'],
  ];
  for (const [rx, quoi] of interdit) { const m = html.match(rx); dire(!m, 'aucun(e) ' + quoi + (m ? ' — trouvé : ' + JSON.stringify(html.slice(Math.max(0, m.index - 60), m.index + 60)) : '')); }
}

/* ── 2. les noms ── */
function alternatives(src) {
  const m = src.match(/const BT_CFG_REGLAGES = ([\s\S]*?);\n/);
  if (!m) return null;
  const corps = m[1].replace(/'\s*\.\s*'/g, '').replace(/^'|'$/g, '');
  const g = corps.match(/\^\(([^)]*)\)/);
  return g ? g[1].split('|').filter(Boolean) : null;
}
function formes(src) {
  const m = src.match(/const BT_CFG_FORMES = \[([\s\S]*?)\n\];/);
  if (!m) return null;
  return new Set([...m[1].matchAll(/^\s*'([a-z0-9_]+)'\s*=>/gm)].map((x) => x[1]));
}
function clesFenetre() {
  const src = fs.readFileSync(path.join(RACINE, 'src', 'fenetres', 'synchro.js'), 'utf8');
  const m = src.match(/var CLES = \{([\s\S]*?)\};/);
  return m ? new Set([...m[1].matchAll(/([a-z0-9_]+):\s*'\$\{T\("/g)].map((x) => x[1])) : null;
}
function manquants(alts, fm, cles) {
  const o = [];
  for (const k of alts) {
    if (!fm.has(k)) o.push(k + ' : pas de forme au serveur (BT_CFG_FORMES, lib-boutique-test.php)');
    if (!cles.has(k)) o.push(k + ' : pas de nom dans la fenêtre (CLES, src/fenetres/synchro.js)');
  }
  return o;
}
function noms() {
  const cles = clesFenetre();
  if (!cles || cles.size < 20) { dire(false, 'la table CLES de synchro.js est introuvable ou presque vide'); return; }
  const dico = require(path.join(RACINE, 'src', 'langue', 'synchro.js'));
  const srcF = fs.readFileSync(path.join(RACINE, 'src', 'fenetres', 'synchro.js'), 'utf8');
  const blocCles = srcF.match(/var CLES = \{([\s\S]*?)\};/)[1];
  const sansEn = [...blocCles.matchAll(/\$\{T\("([^"]+)"\)\}/g)].map((x) => x[1]).filter((t) => !(t in dico));
  dire(!sansEn.length, 'chaque nom de réglage a sa traduction anglaise' + (sansEn.length ? ' — manque : ' + sansEn.join(' · ') : ''));
  const site = path.resolve(process.env.SZ_SITE || path.join(RACINE, '..', 'Sandriza'));
  const lib = path.join(site, 'lib-boutique-test.php');
  if (!fs.existsSync(lib)) { console.log('  --   site absent (' + site + ') : la couverture de BT_CFG_REGLAGES n’est PAS vérifiée ici (SZ_SITE=…)'); return; }
  const src = fs.readFileSync(lib, 'utf8');
  const alts = alternatives(src), fm = formes(src);
  if (!alts || alts.length < 20) { dire(false, 'BT_CFG_REGLAGES illisible dans ' + lib); return; }
  if (!fm) { dire(false, 'BT_CFG_FORMES introuvable dans ' + lib); return; }
  const m = manquants(alts, fm, cles);
  dire(!m.length, alts.length + ' réglages publiables, chacun nommé et décrit' + (m.length ? ' — ' + m.join(' ; ') : ''));
  // la panne provoquée : une clé inventée DOIT être signalée, des deux côtés
  const p = manquants(alts.concat(['cle_inventee_pour_le_banc']), fm, cles);
  dire(p.length === m.length + 2, 'panne provoquée : une clé ajoutée au motif sans nom ni forme est bien refusée');
  dire(!alts.includes('photo_lib'), 'la photothèque (photo_lib) ne passe plus par la Publication');
}

(async () => {
  console.log('Banc — la Publication se lit');
  await dessin();
  noms();
  console.log(fautes ? '\n' + fautes + ' faute(s)' : '\nla Publication se lit');
  process.exit(fautes ? 1 : 0);
})().catch((e) => { console.log('  ECHEC  ' + (e && e.stack || e)); process.exit(1); });
