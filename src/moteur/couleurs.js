'use strict';
/* ══ LES CODES COULEUR DU MOTEUR (réécrits d'après data.js : autoColorCode, colorCode, knownColorNames,
   suggestColorCodes, colorCodeConflicts, buyMax) ══
   Le code d'une couleur sert au SKU de variante et au code-barres : défini dans les métadonnées (colorCodes), sinon
   tiré du nom (deux premières lettres, sans accents). Deux couleurs au même code rendent le scan ambigu. */
const D = require('./donnees');

const cleCouleur = (nom) => String(nom || '').trim().toLowerCase();
// Le code automatique : sans accents, majuscules, alphanumérique, DEUX premières lettres.
const codeAuto = (nom) => {
  const s = String(nom || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  return s.slice(0, 2) || 'X';
};
// Le code effectif : celui des métadonnées, sinon l'automatique.
function code(mg, nom) {
  const k = cleCouleur(nom);
  if (!k) return '';
  const defini = (D.invMeta(mg).colorCodes || {})[k];
  const c = (defini && String(defini).trim()) ? String(defini).trim() : codeAuto(nom);
  return c.toUpperCase().replace(/[^A-Z0-9]/g, '');
}
// Les noms connus : ceux qui ont un code, les personnalisés, et ceux des produits.
function nomsConnus(mg) {
  const meta = D.invMeta(mg);
  const noms = new Set();
  Object.keys(meta.colorCodes || {}).forEach((n) => noms.add(cleCouleur(n)));
  Object.keys(meta.customColors || {}).forEach((n) => noms.add(cleCouleur(n)));
  D.produits(mg).forEach((p) => (Array.isArray(p.colors) ? p.colors : []).forEach((c) => {
    const nm = cleCouleur(typeof c === 'string' ? c : (c && (c.name || c)));
    if (nm) noms.add(nm);
  }));
  noms.delete('');
  return [...noms];
}
// Les codes proposés aux couleurs sans code défini, sans heurter ceux déjà pris (les plus courts noms d'abord).
function suggestions(mg) {
  const fixes = D.invMeta(mg).colorCodes || {};
  const pris = new Set();
  Object.keys(fixes).forEach((n) => { const c = String(fixes[n] || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c) pris.add(c); });
  const plat = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z0-9 ]/g, '');
  const aFaire = nomsConnus(mg).filter((n) => !(fixes[n] && String(fixes[n]).trim()))
    .sort((a, b) => a.length - b.length || a.localeCompare(b, 'fr'));
  const out = {};
  aFaire.forEach((nom) => {
    const p = plat(nom);
    const mots = p.split(/\s+/).filter(Boolean);
    const lettres = p.replace(/\s/g, '');
    const cand = [];
    if (mots[1] && mots[1][0]) cand.push(lettres[0] + mots[1][0]);
    if (mots[2] && mots[2][0]) cand.push(lettres[0] + mots[2][0]);
    if (lettres.length > 1) cand.push(lettres.slice(0, 2));
    for (let k = 2; k < lettres.length && k < 6; k++) cand.push(lettres[0] + lettres[k]);
    for (let d = 2; d <= 9; d++) cand.push((lettres[0] || 'X') + d);
    const choisi = cand.find((c) => c && c.length === 2 && !pris.has(c)) || cand.find((c) => c && !pris.has(c)) || (lettres.slice(0, 3) || 'X');
    pris.add(choisi);
    out[nom] = choisi;
  });
  return out;
}
// Les codes portés par plus d'une couleur : { code: [noms…] }.
function conflits(mg) {
  const par = {};
  nomsConnus(mg).forEach((n) => { const c = code(mg, n); if (!c) return; (par[c] = par[c] || []).push(n); });
  const out = {};
  Object.keys(par).forEach((c) => { if (par[c].length > 1) out[c] = par[c].sort(); });
  return out;
}
// La limite d'achat par commande : jamais sous 1 (une limite à zéro fermerait la boutique).
function limiteAchat(mg) {
  const n = Number(D.invMeta(mg).buyMax);
  return (Number.isFinite(n) && n >= 1) ? Math.floor(n) : 10;
}

module.exports = { cleCouleur, codeAuto, code, nomsConnus, suggestions, conflits, limiteAchat };
