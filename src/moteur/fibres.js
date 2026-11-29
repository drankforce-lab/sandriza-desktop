'use strict';
/* ══ LA RÈGLE DES FIBRES (portée de assets/js/fibres.js : fibresNommees, exigenceComposition) ══
   Loi sur l'étiquetage des textiles : une fiche qui annonce « coton », « soie », « laine »… dans son nom ou sa description
   doit donner sa composition, et celle-ci doit contenir la fibre annoncée. Les mots viennent du site (MOTS_FIBRES, cles.json). */
const CLES = require('./cles.json');

const sansAccent = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const RE_MOTS = CLES.MOTS_FIBRES.map(({ cle, mots }) => ({ cle,
  re: new RegExp('(?<![\\p{L}\\p{N}])(' + mots.map((m) => sansAccent(m).replace(/ /g, '\\s+')).join('|') + ')(?![\\p{L}\\p{N}])', 'giu') }));

/** Les fibres NOMMÉES dans un texte : [{ cle, mot }], une par fibre, le mot tel qu'il est écrit. */
function fibresNommees(texte) {
  const brut = String(texte || ''), net = sansAccent(brut);
  const out = [];
  const alignes = net.length === brut.length;
  RE_MOTS.forEach(({ cle, re }) => {
    re.lastIndex = 0;
    const m = re.exec(net);
    if (m) out.push({ cle, mot: alignes ? brut.substr(m.index, m[0].length) : m[0] });
  });
  return out;
}

/** { requise, mots, manquantes, vide } pour un produit. */
function exigenceComposition(nom, description, composition) {
  const vus = fibresNommees(String(nom || '') + ' \n ' + String(description || ''));
  const compo = String(composition || '').trim();
  const dans = new Set(fibresNommees(compo).map((x) => x.cle));
  const manquantes = compo ? vus.filter((x) => x.cle !== 'fibre' && !dans.has(x.cle)).map((x) => x.mot) : [];
  return { requise: vus.length > 0, mots: vus.map((x) => x.mot), manquantes, vide: !compo };
}

module.exports = { fibresNommees, exigenceComposition };
