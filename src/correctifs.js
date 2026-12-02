'use strict';
/* ══ LES CORRECTIFS SIGNÉS (2026-12-02, sa demande : « je ne veux pas à chaque fois reconstruire l'application mais corriger
   les problèmes sous forme de patch ou service pack ») ══

   UN CORRECTIF = un paquet JSON { format, canal, base, numero, cree, note, fichiers: [{ chemin, sha256, contenu (base64) }] }
   et sa SIGNATURE ed25519 (fichier .sig, base64), faite avec une clé privée qui ne quitte JAMAIS le poste du propriétaire
   (tools/correctif-cle.js). L'application porte la clé PUBLIQUE (src/correctifs-cle.js) et REFUSE :
     · une signature absente ou fausse (un octet changé suffit) ;
     · une autre version de base que la sienne (un correctif vaut pour UNE version installée) ;
     · un autre canal (essai / production) ;
     · un fichier dont l'empreinte ne correspond pas ;
     · un chemin hors de src/, ou qui ne se corrige pas par correctif (voir CHEMIN_PERMIS).

   APPLIQUÉ AU REDÉMARRAGE, PAR L'AMORCE (src/amorce.js) : le fichier corrigé est COMPILÉ SOUS LE NOM DU FICHIER D'ORIGINE —
   ses require relatifs et son __dirname restent exacts ; rien d'autre ne bouge.

   RETOUR ARRIÈRE : un correctif tout juste appliqué est « en essai » jusqu'à ce que l'application CONFIRME un démarrage réussi
   (main.js, fenêtre principale prête + délai). Deux lancements sans confirmation → il est REFUSÉ et le précédent revient.

   Ce module ne dépend PAS d'Electron : tools/banc-correctifs.js l'éprouve tel quel. */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const Module = require('module');

const FORMAT = 1;
const ESSAIS_MAX = 2;   // lancements sans confirmation avant le retour arrière

/* Ce qui se corrige par correctif : du JS ou du JSON sous src/, chargé par require. Pas l'amorce ni ce module (ils appliquent
   les correctifs), pas les scripts de fenêtre (chargés par leur CHEMIN, hors require), pas la clé publique. */
function cheminPermis(c) {
  const p = String(c || '').replace(/\\/g, '/');
  if (!/^src\/[A-Za-z0-9_\-\/.]+\.(js|json)$/.test(p) || p.includes('..')) return false;
  if (/^src\/(amorce|correctifs|correctifs-cle)\.js$/.test(p)) return false;
  if (/preload/i.test(path.basename(p))) return false;
  if (p === 'src/essai-natif.json') return false;
  return true;
}

const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

/** Vérifie un paquet (texte EXACT reçu) et sa signature. Rend { ok, motif, paquet }. */
function verifier(texte, signatureB64, attendu, clePublique) {
  const t = String(texte || '');
  let sig = null;
  try { sig = Buffer.from(String(signatureB64 || '').trim(), 'base64'); } catch (e) { sig = null; }
  if (!sig || sig.length !== 64) return { ok: false, motif: 'signature_absente' };
  if (!clePublique) return { ok: false, motif: 'pas_de_cle' };
  let bon = false;
  try { bon = crypto.verify(null, Buffer.from(t, 'utf8'), clePublique, sig); } catch (e) { bon = false; }
  if (!bon) return { ok: false, motif: 'signature_fausse' };
  let p = null;
  try { p = JSON.parse(t); } catch (e) { return { ok: false, motif: 'illisible' }; }
  if (!p || p.format !== FORMAT) return { ok: false, motif: 'format' };
  if (String(p.base) !== String(attendu.base)) return { ok: false, motif: 'autre_version' };
  if (String(p.canal) !== String(attendu.canal)) return { ok: false, motif: 'autre_canal' };
  if (!Number.isInteger(p.numero) || p.numero < 1) return { ok: false, motif: 'numero' };
  if (!Array.isArray(p.fichiers) || !p.fichiers.length) return { ok: false, motif: 'vide' };
  for (const f of p.fichiers) {
    if (!f || !cheminPermis(f.chemin)) return { ok: false, motif: 'chemin_refuse', detail: String(f && f.chemin) };
    let b = null;
    try { b = Buffer.from(String(f.contenu || ''), 'base64'); } catch (e) { b = null; }
    if (!b || sha256(b) !== String(f.sha256 || '')) return { ok: false, motif: 'empreinte', detail: String(f.chemin) };
  }
  return { ok: true, paquet: p };
}

// ── l'état, par version de base : userData/correctifs/<base>/etat.json ──
const dossierBase = (userData, base) => path.join(userData, 'correctifs', String(base));
function lireEtat(userData, base) {
  try { const e = JSON.parse(fs.readFileSync(path.join(dossierBase(userData, base), 'etat.json'), 'utf8')); if (e && typeof e === 'object') return Object.assign(etatVide(), e); } catch (e) {}
  return etatVide();
}
function etatVide() { return { actif: null, precedent: null, enAttente: null, enEssai: null, lancements: 0, refuses: [], journal: [] }; }
function ecrireEtat(userData, base, e) {
  const d = dossierBase(userData, base);
  fs.mkdirSync(d, { recursive: true });
  const tmp = path.join(d, 'etat.json.tmp');
  fs.writeFileSync(tmp, JSON.stringify(e, null, 1));
  fs.renameSync(tmp, path.join(d, 'etat.json'));
}
const noter = (e, quoi) => { e.journal = (e.journal || []).concat([{ t: new Date().toISOString(), quoi }]).slice(-40); };

/** Installe un paquet VÉRIFIÉ : ses fichiers sous userData/correctifs/<base>/<numero>/, puis « en attente » (au prochain lancement). */
function installer(userData, paquet) {
  const e = lireEtat(userData, paquet.base);
  if ((e.refuses || []).includes(paquet.numero)) return { ok: false, motif: 'deja_refuse' };
  if (e.actif && paquet.numero <= e.actif) return { ok: false, motif: 'deja_applique' };
  const d = path.join(dossierBase(userData, paquet.base), String(paquet.numero));
  fs.rmSync(d, { recursive: true, force: true });
  for (const f of paquet.fichiers) {
    const cible = path.join(d, 'fichiers', f.chemin);
    fs.mkdirSync(path.dirname(cible), { recursive: true });
    fs.writeFileSync(cible, Buffer.from(f.contenu, 'base64'));
  }
  fs.writeFileSync(path.join(d, 'paquet.json'), JSON.stringify({ numero: paquet.numero, note: paquet.note || '', cree: paquet.cree || '',
    fichiers: paquet.fichiers.map((f) => ({ chemin: f.chemin, sha256: f.sha256 })) }, null, 1));
  e.enAttente = paquet.numero;
  noter(e, 'installé : correctif ' + paquet.numero + ' (au prochain lancement)');
  ecrireEtat(userData, paquet.base, e);
  return { ok: true };
}

/** Au lancement (amorce) : le retour arrière d'abord, puis l'éventuel correctif en attente. Rend le numéro actif (ou null). */
function demarrage(userData, base) {
  const e = lireEtat(userData, base);
  if (e.enEssai) {
    e.lancements = (e.lancements || 0) + 1;
    if (e.lancements > ESSAIS_MAX) {
      noter(e, 'RETOUR ARRIÈRE : correctif ' + e.enEssai + ' refusé (' + ESSAIS_MAX + ' lancements sans démarrage confirmé)');
      e.refuses = (e.refuses || []).concat([e.enEssai]);
      e.actif = e.precedent || null; e.enEssai = null; e.lancements = 0;
    }
  }
  if (e.enAttente && !(e.refuses || []).includes(e.enAttente)) {
    e.precedent = e.actif; e.actif = e.enAttente; e.enEssai = e.enAttente; e.lancements = 1;
    noter(e, 'appliqué : correctif ' + e.actif + ' (en essai jusqu’au démarrage confirmé)');
  }
  e.enAttente = null;
  ecrireEtat(userData, base, e);
  return e.actif || null;
}

/** Démarrage réussi (main.js) : le correctif en essai est gardé. */
function confirmer(userData, base) {
  const e = lireEtat(userData, base);
  if (!e.enEssai) return false;
  noter(e, 'confirmé : correctif ' + e.enEssai);
  e.enEssai = null; e.lancements = 0; e.precedent = null;
  ecrireEtat(userData, base, e);
  return true;
}

/* LA SUBSTITUTION À LA LECTURE : un fichier de l'application (racine = dossier qui contient src/) qui a sa version corrigée
   est compilé AVEC LE CONTENU CORRIGÉ SOUS SON NOM D'ORIGINE. Rend la liste des fichiers substitués. */
function appliquer(userData, base, numero, racine) {
  if (!numero) return [];
  const dCorr = path.join(dossierBase(userData, base), String(numero), 'fichiers');
  if (!fs.existsSync(dCorr)) return [];
  const corrige = (filename) => {
    const rel = path.relative(racine, filename).replace(/\\/g, '/');
    if (rel.startsWith('..') || !cheminPermis(rel)) return null;
    const p = path.join(dCorr, rel);
    return fs.existsSync(p) ? p : null;
  };
  const js = Module._extensions['.js'], json = Module._extensions['.json'];
  Module._extensions['.js'] = function (module, filename) {
    const p = corrige(filename);
    if (p) return module._compile(fs.readFileSync(p, 'utf8'), filename);
    return js(module, filename);
  };
  Module._extensions['.json'] = function (module, filename) {
    const p = corrige(filename);
    if (p) { module.exports = JSON.parse(fs.readFileSync(p, 'utf8').replace(/^﻿/, '')); return; }
    return json(module, filename);
  };
  const liste = [];
  (function parcourir(d, pre) { for (const n of fs.readdirSync(d)) { const q = path.join(d, n); if (fs.statSync(q).isDirectory()) parcourir(q, pre + n + '/'); else liste.push(pre + n); } })(dCorr, '');
  return liste;
}

module.exports = { FORMAT, ESSAIS_MAX, cheminPermis, sha256, verifier, installer, demarrage, confirmer, appliquer, lireEtat, dossierBase };
