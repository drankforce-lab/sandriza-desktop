'use strict';
/* ══ LA FERMETURE DES DÉFINITIONS D'UN MODULE DU SITE (outil des générateurs) ══
   Un module du site est une IIFE « const X = (() => { … })(); » ou « window.X = (() => { … })(); » : ses définitions
   de premier niveau sont indentées de DEUX espaces. À partir des noms voulus (les cœurs), on suit les identifiants
   qu'ils emploient vers les autres définitions de premier niveau, jusqu'à ce que rien ne s'ajoute. Rend les textes,
   TELS QUELS, dans l'ordre du fichier (l'extracteur extraire-def.js découpe chaque définition).
     fermeture(texteDuModule, ['_coeurA', '_coeurB'], { exclure: ['renderAdmin'] }) → { noms, texte } */
const extraire = require('./extraire-def');

function definitions(src) {
  const noms = new Map();   // nom → position
  const re = /\n {2}(?:(?:const|let) ([A-Za-z_$][\w$]*)(?:\s*=|,)|(?:async )?function ([A-Za-z_$][\w$]*)\s*\()/g;
  let m;
  while ((m = re.exec(src))) { const n = m[1] || m[2]; if (!noms.has(n)) noms.set(n, m.index); }
  // « const a = 1, b = 2; » : les noms suivants d'une même déclaration (au premier niveau)
  const reMulti = /\n {2}(?:const|let) [^\n;]*?,\s*([A-Za-z_$][\w$]*)\s*=/g;
  while ((m = reMulti.exec(src))) { if (!noms.has(m[1])) noms.set(m[1], m.index); }
  return noms;
}

function fermeture(src, entrees, opts) {
  const o = opts || {};
  const exclure = new Set(o.exclure || []);
  const defs = definitions(src);
  // Le texte d'un nom ; une déclaration multiple (« const a = …, b = … ; ») se rattache au PREMIER nom.
  const texteDe = new Map();
  const prendre = (n) => {
    if (texteDe.has(n)) return texteDe.get(n);
    let t;
    try { t = extraire(src, n, o.fichier || 'module', '  '); } catch (e) { t = null; }
    texteDe.set(n, t);
    return t;
  };
  const vus = new Set(), file = [...entrees];
  while (file.length) {
    const n = file.shift();
    if (vus.has(n) || exclure.has(n)) continue;
    if (!defs.has(n)) throw new Error('pas une définition de premier niveau : ' + n);
    vus.add(n);
    const t = prendre(n);
    if (t == null) {
      // Un nom secondaire d'une déclaration multiple (« const a = 1, b = 2; ») est porté par le premier. Tout autre échec
      // est une définition PERDUE : on refuse, au lieu de rendre un cœur qui lèverait « n is not defined » à l'usage.
      const multi = new RegExp('\\n {2}(?:const|let) [^\\n;]*,\\s*' + n.replace(/\$/g, '\\$') + '\\s*=').test(src);
      if (!multi) throw new Error('définition introuvable par l’extracteur : ' + n + ' (' + (o.fichier || 'module') + ')');
      continue;
    }
    // Les RÉFÉRENCES seulement : ni les commentaires (« voir `deleteOrder` » tirait la corbeille entière), ni les chaînes,
    // ni les accès de propriété (« Object.keys » n'emploie pas la définition `keys`).
    const code = t.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:\\])\/\/[^\n]*/g, '$1 ')
      .replace(/'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"/g, '""')
      // « ..._tous(…) » est un ÉTALEMENT, pas un accès de propriété : `_tous` y est bien employé.
      .replace(/\.\.\./g, ' ');
    const ids = new Set((code.match(/(^|[^.\w$])([A-Za-z_$][\w$]*)/g) || []).map((x) => x.replace(/^[^A-Za-z_$]/, '')));
    ids.forEach((id) => { if (id !== n && defs.has(id) && !vus.has(id) && !exclure.has(id)) file.push(id); });
  }
  // Les noms dont l'extraction a échoué sont des noms secondaires : on garde celui qui porte la déclaration.
  const garder = [...vus].filter((n) => texteDe.get(n) != null);
  garder.sort((a, b) => defs.get(a) - defs.get(b));
  const vusTexte = new Set();
  const textes = garder.map((n) => texteDe.get(n)).filter((t) => (vusTexte.has(t) ? false : (vusTexte.add(t), true)));
  return { noms: [...vus], texte: textes.join('\n') };
}

/** Le corps de l'IIFE d'un module : du début de « ouverture » à la fin de l'IIFE (même tranche que moteur-porter). */
function corpsModule(fichierTexte, ouverture) {
  const d = fichierTexte.indexOf(ouverture);
  if (d < 0) throw new Error('ouverture introuvable : ' + ouverture);
  const reste = fichierTexte.slice(d + ouverture.length);
  const f = reste.indexOf('\n})();');
  return '\n' + (f >= 0 ? reste.slice(0, f) : reste);
}

module.exports = { fermeture, definitions, corpsModule };
