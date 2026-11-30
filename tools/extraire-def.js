'use strict';
/* L'extracteur « tel quel » des générateurs (admin-routines-generer.js, bankrec-generer.js) : la définition
   « const|let NOM = … ; » complète d'un fichier du site, à l'équilibre des accolades. */
// La définition « const NOM = … ; » complète, à l'équilibre des accolades (chaînes, gabarits, commentaires sautés).
// `retrait` (facultatif) : l'indentation EXACTE de la définition (« '  ' » : le premier niveau d'un module). Sans lui, la
// première occurrence à n'importe quelle profondeur — une variable locale homonyme d'une autre fonction la prendrait.
function extraire(ADMIN, nom, fichier, retrait) {
  const ind = retrait == null ? '\\s*' : retrait;
  const re = new RegExp('\\n' + ind + '(?:const|let) ' + nom.replace(/\$/g, '\\$') + '\\s*=(?![=>])\\s*');   // « const getCamps= () » aussi
  // « function NOM(…) { … } » aussi : elle finit à son accolade fermante (pas de « ; »)
  const reF = new RegExp('\\n' + ind + '(?:async )?function ' + nom.replace(/\$/g, '\\$') + '(?=\\()');
  const mc = re.exec(ADMIN), m = mc || reF.exec(ADMIN), fonction = !mc && !!m;
  if (!m) throw new Error('introuvable dans ' + (fichier || '?') + ' : ' + nom);
  const debut = m.index + m[0].length;
  let i = debut, prof = 0, vu = false;
  const pile = [];   // gabarits imbriqués : la profondeur d'accolades à laquelle on retourne dans le gabarit
  const lireChaine = (q) => { i++; while (i < ADMIN.length && ADMIN[i] !== q) { if (ADMIN[i] === '\\') i++; i++; } i++; };
  const lireGabarit = () => {   // à partir de « ` » ou de la reprise après « } » d'une substitution
    i++;
    while (i < ADMIN.length) {
      const c = ADMIN[i];
      if (c === '\\') { i += 2; continue; }
      if (c === '`') { i++; return; }
      if (c === '$' && ADMIN[i + 1] === '{') { pile.push(prof); prof++; i += 2; return 'sub'; }
      i++;
    }
  };
  while (i < ADMIN.length) {
    const c = ADMIN[i], d = ADMIN[i + 1];
    if (c === '/' && d === '/') { while (i < ADMIN.length && ADMIN[i] !== '\n') i++; continue; }
    if (c === '/' && d === '*') { i = ADMIN.indexOf('*/', i + 2) + 2; continue; }
    if (c === '"' || c === "'") { lireChaine(c); continue; }
    if (c === '/') {   // un littéral d'expression régulière (après un opérateur ou une ouverture), pas une division
      let k = i - 1; while (k >= 0 && /\s/.test(ADMIN[k])) k--;
      if (k < 0 || '(,=:[!&|?{};+-*%<>~^'.indexOf(ADMIN[k]) >= 0 || /return$/.test(ADMIN.slice(Math.max(0, k - 5), k + 1))) {
        i++; let classe = false;
        while (i < ADMIN.length) { const e = ADMIN[i]; if (e === '\\') { i += 2; continue; } if (e === '[') classe = true; else if (e === ']') classe = false; else if (e === '/' && !classe) break; i++; }
        i++; while (/[a-z]/i.test(ADMIN[i])) i++; continue;
      }
    }
    if (c === '`') { lireGabarit(); continue; }
    if (c === '{' || c === '(' || c === '[') { prof++; vu = true; i++; continue; }
    if (c === '}' || c === ')' || c === ']') {
      prof--; i++;
      if (c === '}' && pile.length && pile[pile.length - 1] === prof) { pile.pop(); i--; lireGabarit(); continue; }
      if (fonction && c === '}' && prof === 0) return m[0].trim() + ADMIN.slice(debut, i);
      continue;
    }
    if (c === ';' && prof === 0) return m[0].trim() + ' ' + ADMIN.slice(debut, i + 1);   // « let X = null; » aussi
    i++;
  }
  throw new Error('fin introuvable : ' + nom);
}

module.exports = extraire;
