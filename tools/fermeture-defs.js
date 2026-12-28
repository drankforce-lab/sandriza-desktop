'use strict';
/* ══ LA FERMETURE DES DÉFINITIONS D'UN MODULE DU SITE (outil des générateurs) ══
   Un module du site est une IIFE « const X = (() => { … })(); » ou « window.X = (() => { … })(); » : ses définitions
   de premier niveau sont indentées de DEUX espaces. À partir des noms voulus (les cœurs), on suit les identifiants
   qu'ils emploient vers les autres définitions de premier niveau, jusqu'à ce que rien ne s'ajoute. Rend les textes,
   TELS QUELS, dans l'ordre du fichier (l'extracteur extraire-def.js découpe chaque définition).
     fermeture(texteDuModule, ['_coeurA', '_coeurB'], { exclure: ['renderAdmin'] }) → { noms, texte } */
const extraire = require('./extraire-def');
const lignesPartagees = new Set();   // les noms déclarés en second sur une ligne (voir definitions)

function definitions(src) {
  lignesPartagees.clear();  // propre à CE source
  const noms = new Map();   // nom → position
  const re = /\n {2}(?:(?:const|let) ([A-Za-z_$][\w$]*)(?:\s*=|,)|(?:async )?function ([A-Za-z_$][\w$]*)\s*\()/g;
  let m;
  while ((m = re.exec(src))) { const n = m[1] || m[2]; if (!noms.has(n)) noms.set(n, m.index); }
  // « const a = 1, b = 2; » : les noms suivants d'une même déclaration (au premier niveau)
  const reMulti = /\n {2}(?:const|let) [^\n;]*?,\s*([A-Za-z_$][\w$]*)\s*=/g;
  while ((m = reMulti.exec(src))) { if (!noms.has(m[1])) noms.set(m[1], m.index); }
  // « let _jvN = 0; const _jv = []; » : une SECONDE déclaration sur la même ligne (2026-11-30 : _jv perdu, l'import CSV
  // levait « _jv is not defined »). Elle se rattache à la ligne entière (voir `lignePartagee`).
  const reLigne = /\n {2}(?:const|let) [^\n]*/g;
  while ((m = reLigne.exec(src))) {
    // seulement au NIVEAU ZÉRO de la ligne : un « ; const i = » dans le corps d'une fonction écrite sur une ligne
    // (« => { …; const i = … } ») n'est pas une déclaration de premier niveau.
    const ligne = m[0];
    let prof = 0, q = null;
    for (let i = 0; i < ligne.length; i++) {
      const c = ligne[i];
      if (q) { if (c === '\\') { i++; continue; } if (c === q) q = null; continue; }
      if (c === '\'' || c === '"' || c === '`') { q = c; continue; }
      if (c === '/' && ligne[i + 1] === '/') break;
      if (c === '(' || c === '{' || c === '[') prof++;
      else if (c === ')' || c === '}' || c === ']') prof--;
      else if (c === ';' && prof === 0) {
        const x = /^;\s*(?:const|let)\s+([A-Za-z_$][\w$]*)\s*=/.exec(ligne.slice(i));
        if (x && !noms.has(x[1])) { noms.set(x[1], m.index); lignesPartagees.add(x[1]); }
      }
    }
  }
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
    if (lignesPartagees.has(n)) {
      // la ligne ENTIÈRE (les déclarations qu'elle porte) : le premier nom de la ligne porte le même texte
      const d = defs.get(n) + 1, f = src.indexOf('\n', d);
      t = src.slice(d, f < 0 ? src.length : f);
      texteDe.set(n, t);
      const premier = (t.match(/^\s*(?:const|let)\s+([A-Za-z_$][\w$]*)/) || [])[1];
      if (premier) texteDe.set(premier, t);
      return t;
    }
    try { t = extraire(src, n, o.fichier || 'module', '  '); } catch (e) { t = null; }
    // si un autre nom de la même ligne a déjà pris la ligne entière, on la garde (pas deux fois la même déclaration)
    if (t != null && [...lignesPartagees].some((x) => defs.get(x) === defs.get(n))) {
      const d = defs.get(n) + 1, fl = src.indexOf('\n', d); t = src.slice(d, fl < 0 ? src.length : fl);
    }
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
  // LES INSTRUCTIONS QUI REMPLISSENT UNE DÉFINITION RETENUE (2026-11-30) : « const PERMISSIONS = {}; » suivi de
  // « Object.entries(PERMISSION_DEFS).forEach(… PERMISSIONS[k] = … ) » au premier niveau. Sans elles, la définition est
  // copiée VIDE (l’administrateur général n'avait aucune permission). On ne prend qu'une instruction qui ÉCRIT dans une
  // définition retenue (X[…] = , X.y = , X.push/set/add(), et jamais une qui touche la page (document, minuteries,
  // écouteurs) — celles-là n'ont rien à faire au moteur.
  const instrs = instructions(src);
  // …et celles écrites SUR LA LIGNE de leur déclaration (« const FIBRE = {}; LISTE_FIBRES.forEach(… FIBRE[k] = …); ») :
  // l'extracteur s'arrête au « ; » de la déclaration, le reste de la ligne est une instruction comme une autre.
  for (const [n, pos] of defs) {
    const t = prendre(n); if (!t) continue;
    const debut = src.indexOf(t.trim(), pos); if (debut < 0) continue;
    const fin = debut + t.trim().length, nl = src.indexOf('\n', fin);
    const reste = src.slice(fin, nl < 0 ? src.length : nl);
    if (reste.trim() && !/^\s*(\/\/|\/\*)/.test(reste)) instrs.push({ pos: pos + 0.5, texte: '  ' + reste.trim() });
  }
  const prises = [];
  let ajout = true;
  while (ajout) {
    ajout = false;
    for (const it of instrs) {
      if (it.prise || /\b(document|addEventListener|setInterval|setTimeout|requestAnimationFrame|MutationObserver)\b/.test(it.texte)) continue;
      const ecrit = [...vus].some((n) => new RegExp('(^|[^.\\w$])' + n.replace(/\$/g, '\\$') + '\\s*(\\[[^\\]]*\\]\\s*=[^=]|\\.[A-Za-z_$][\\w$]*\\s*=[^=]|\\.(push|set|add)\\()').test(it.texte));
      if (!ecrit) continue;
      it.prise = true; prises.push(it); ajout = true;
      const code = it.texte.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:\\])\/\/[^\n]*/g, '$1 ')
        .replace(/'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"/g, '""').replace(/\.\.\./g, ' ');
      const ids = new Set((code.match(/(^|[^.\w$])([A-Za-z_$][\w$]*)/g) || []).map((x) => x.replace(/^[^A-Za-z_$]/, '')));
      const neufs = [...ids].filter((id) => defs.has(id) && !vus.has(id) && !exclure.has(id));
      if (neufs.length) { neufs.forEach((n) => file.push(n)); boucle(); }
    }
  }
  function boucle() {
    while (file.length) {
      const n = file.shift();
      if (vus.has(n) || exclure.has(n)) continue;
      if (!defs.has(n)) throw new Error('pas une définition de premier niveau : ' + n);
      vus.add(n);
      const t = prendre(n);
      if (t == null) continue;
      const code = t.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:\\])\/\/[^\n]*/g, '$1 ')
        .replace(/'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"/g, '""').replace(/\.\.\./g, ' ');
      const ids = new Set((code.match(/(^|[^.\w$])([A-Za-z_$][\w$]*)/g) || []).map((x) => x.replace(/^[^A-Za-z_$]/, '')));
      ids.forEach((id) => { if (id !== n && defs.has(id) && !vus.has(id) && !exclure.has(id)) file.push(id); });
    }
  }
  // Les noms dont l'extraction a échoué sont des noms secondaires : on garde celui qui porte la déclaration.
  const garder = [...vus].filter((n) => texteDe.get(n) != null);
  const morceaux = garder.map((n) => ({ pos: defs.get(n), texte: texteDe.get(n) })).concat(prises.map((it) => ({ pos: it.pos, texte: it.texte })));
  morceaux.sort((a, b) => a.pos - b.pos);
  const vusTexte = new Set();
  const textes = morceaux.map((m) => m.texte).filter((t) => (vusTexte.has(t) ? false : (vusTexte.add(t), true)));
  return { noms: [...vus], instructions: prises.length, texte: textes.join('\n') };
}

/** Les instructions de premier niveau (deux espaces) qui ne sont pas des déclarations : leur texte et leur position.
    Le texte va jusqu'au « ; » ou à la fin de ligne au niveau zéro (parenthèses, accolades, crochets, chaînes). */
function instructions(src) {
  const res = [];
  const re = /\n {2}(?![ \t\n]|(?:const|let|var|function|async function|class|return|\/\/|\/\*|\*|\}|\)|\]|case |default:|else|catch|finally)\b)/g;
  // Ce qui est DANS une chaîne, un gabarit ou un commentaire ne commence jamais une instruction (le HTML des gabarits).
  const dehors = new Uint8Array(src.length + 1);
  { let q = null; const pile = [];
    for (let i = 0; i < src.length; i++) {
      const c = src[i];
      if (q === '//') { if (c === '\n') { q = null; dehors[i] = 1; } continue; }
      if (q === '/*') { if (c === '*' && src[i + 1] === '/') { q = null; i++; } continue; }
      if (q === '`') { if (c === '\\') { i++; continue; } if (c === '`') { q = null; continue; } if (c === '$' && src[i + 1] === '{') { pile.push(0); q = null; i++; } continue; }
      if (q) { if (c === '\\') { i++; continue; } if (c === q || c === '\n') q = null; continue; }
      dehors[i] = 1;
      if (c === '/' && src[i + 1] === '/') { q = '//'; continue; }
      if (c === '/' && src[i + 1] === '*') { q = '/*'; continue; }
      if (c === '\'' || c === '"' || c === '`') { q = c; continue; }
      if (pile.length) { if (c === '{') pile[pile.length - 1]++; else if (c === '}') { if (pile[pile.length - 1] === 0) { pile.pop(); q = '`'; } else pile[pile.length - 1]--; } }
    } }
  let m;
  while ((m = re.exec(src))) {
    if (!dehors[m.index]) continue;
    const debut = m.index + 3;
    if (/^(const|let|var|function|async|return|\/\/|\/\*|\*|\}|\)|\])/.test(src.slice(debut, debut + 9))) continue;
    let i = debut, prof = 0, q = null;
    for (; i < src.length; i++) {
      const c = src[i];
      if (q) { if (c === '\\') { i++; continue; } if (c === q) q = null; continue; }
      if (c === '/' && src[i + 1] === '/') { const f = src.indexOf('\n', i); i = (f < 0 ? src.length : f) - 1; continue; }
      if (c === '/' && src[i + 1] === '*') { const f = src.indexOf('*/', i + 2); i = (f < 0 ? src.length : f + 1); continue; }
      if (c === '\'' || c === '"' || c === '`') { q = c; continue; }
      if (c === '(' || c === '{' || c === '[') prof++;
      else if (c === ')' || c === '}' || c === ']') { prof--; if (prof < 0) break; }
      else if (prof === 0 && (c === ';' || c === '\n')) { if (c === ';') i++; break; }
    }
    if (prof !== 0 && prof !== -1) continue;
    res.push({ pos: m.index, texte: '  ' + src.slice(debut, i).replace(/\s+$/, '') });
    re.lastIndex = i;
  }
  return res;
}

/** Le corps de l'IIFE d'un module : du début de « ouverture » à la fin de l'IIFE (même tranche que moteur-porter). */
function corpsModule(fichierTexte, ouverture) {
  const d = fichierTexte.indexOf(ouverture);
  if (d < 0) throw new Error('ouverture introuvable : ' + ouverture);
  const reste = fichierTexte.slice(d + ouverture.length);
  const f = reste.indexOf('\n})();');
  return '\n' + (f >= 0 ? reste.slice(0, f) : reste);
}

module.exports = { fermeture, definitions, corpsModule, instructions };
