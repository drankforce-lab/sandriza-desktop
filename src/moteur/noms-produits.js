'use strict';
/* ══ DEUX ARTICLES NE PORTENT PAS LE MÊME NOM (2026-12-28, sa demande : « tu ne peux pas donner et accepter deux noms similaires » —
   deux capes différentes s'appelaient « Cape Kenauk ») ══
   semblables(a, b) : le même nom aux accents, majuscules, ponctuation, ordre des mots et petits mots près, ou UNE lettre d'écart
   (jamais un chiffre : « Jean 501 » et « Jean 502 » sont deux noms). dejaPris : l'article qui porte déjà ce nom, ou null.
   Pour l'IA, plus strict : le NOM PROPRE (« Kenauk ») ne ressert pas, même avec un autre type de pièce. */
const D = require('./donnees');

const norm = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/œ/g, 'oe').replace(/[^a-z0-9]+/g, ' ').trim();
const PETITS = new Set(['le', 'la', 'les', 'l', 'un', 'une', 'de', 'du', 'des', 'd', 'a', 'au', 'aux', 'et', 'en']);
const cle = (t) => { const m = norm(t).split(' ').filter(Boolean), g = m.filter((x) => !PETITS.has(x)); return (g.length ? g : m).sort().join(' '); };

// une seule lettre ajoutée, retirée ou changée
function uneLettre(a, b) {
  if (a === b || Math.abs(a.length - b.length) > 1 || Math.min(a.length, b.length) < 7) return false;
  let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++;
  let x = a.length - 1, y = b.length - 1; while (x >= i && y >= i && a[x] === b[y]) { x--; y--; }
  if (x - i > 0 || y - i > 0) return false;
  return !/\d/.test(a.slice(i, x + 1) + b.slice(i, y + 1));
}
const semblables = (a, b) => { const x = cle(a), y = cle(b); return !!x && !!y && (x === y || uneLettre(norm(a), norm(b))); };

const autres = (mg, sauf) => { try { return (D.produits(mg) || []).filter((p) => p && p.name && String(p.id) !== String(sauf || '')); } catch (e) { return []; } };
const dejaPris = (mg, nom, sauf) => autres(mg, sauf).find((p) => semblables(p.name, nom)) || null;

// les noms propres d'un nom d'article : les mots à majuscule après le premier (« Cape Kenauk » → Kenauk)
const propres = (nom) => String(nom || '').trim().split(/[\s,()«»]+/).slice(1).filter((m) => /^\p{Lu}[\p{L}'’-]{2,}$/u.test(m) && m !== m.toUpperCase());
function reserves(noms) {
  const vus = new Map();
  noms.forEach((n) => propres(n).forEach((m) => { const k = norm(m); if (k && !vus.has(k)) vus.set(k, m); }));
  return Array.from(vus.values());
}
/* Pour une proposition de l'IA : { regle } à joindre à la consigne ('' si la boutique est vide), pris(nom) = le nom refusé.
   `plus` : des noms pas encore en boutique (les autres fiches du même lot d'importation). */
function pourIa(mg, sauf, plus) {
  const noms = autres(mg, sauf).map((p) => p.name).concat((plus || []).filter(Boolean));
  const res = reserves(noms), cles = new Set(res.map(norm));
  return {
    regle: res.length ? ' NOMS DÉJÀ PRIS dans la boutique : le nom propre que tu choisis ne doit être AUCUN de ceux-ci, ni leur ressembler : ' + res.slice(-500).join(', ') + '.' : '',
    pris: (nom) => !!nom && (noms.some((n) => semblables(n, nom)) || propres(nom).some((m) => cles.has(norm(m)))),
  };
}
module.exports = { semblables, dejaPris, pourIa, propres };
