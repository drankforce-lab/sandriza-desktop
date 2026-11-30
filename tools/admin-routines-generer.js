'use strict';
/* ══ LES ROUTINES DE PAGE TIRÉES D'ADMIN.JS (générateur) ══
   Certaines fonctions du site ne vivent que dans la fermeture d'admin.js (non exportées) et dépendent de la page
   (l'infolettre : gabarits et envoi par le relais Resend). En attendant leur migration (étape 5), le moteur les exécute
   DANS LA PAGE, copiées TELLES QUELLES — jamais réécrites à la main. Relancer quand admin.js change :
     node tools/admin-routines-generer.js [chemin du site]
   Sortie : src/moteur/admin-routines.js — une routine par geste, « async function (...args) » autonome. */
const fs = require('fs');
const path = require('path');
const SITE = process.argv[2] || path.join(__dirname, '..', '..', 'Sandriza');
const ADMIN = fs.readFileSync(path.join(SITE, 'assets', 'js', 'admin.js'), 'utf8');

// La définition « const NOM = … ; » complète, à l'équilibre des accolades (chaînes, gabarits, commentaires sautés).
function extraire(nom) {
  const re = new RegExp('\\n\\s*(?:const|let) ' + nom.replace(/\$/g, '\\$') + ' = ');
  const m = re.exec(ADMIN);
  if (!m) throw new Error('introuvable dans admin.js : ' + nom);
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
      continue;
    }
    if (c === ';' && prof === 0) return m[0].trim() + ' ' + ADMIN.slice(debut, i + 1);   // « let X = null; » aussi
    i++;
  }
  throw new Error('fin introuvable : ' + nom);
}

const ROUTINES = {
  // admin.js _sendStoreCreditEmail : le courriel « un crédit boutique vous a été émis » (après un remboursement en crédit)
  // admin.js _buildReturnLabelPdf : l'étiquette de retour « maison » (PDF jsPDF, dans la langue du client) — rend une data URL
  RETOUR_PDF: { args: ['r', 'order', 'carrierKey', 'lang'], defs: ['CARRIERS', '_jsPDFPromise', '_ensureJsPDF', '_getReturnAddress', '_buildReturnLabelPdf'], appel: '_buildReturnLabelPdf(r, order, carrierKey, lang)' },
  COURRIEL_CREDIT: { args: ['credit', 'to', 'name', 'orderRef'], defs: ['_e', '_storeCreditEmailBlock', '_sendStoreCreditEmail'], appel: '_sendStoreCreditEmail(credit, to, name, orderRef)' },
};

let sortie = "'use strict';\n/* GÉNÉRÉ par tools/admin-routines-generer.js depuis admin.js — NE PAS MODIFIER À LA MAIN. */\nmodule.exports = {\n";
for (const [nom, r] of Object.entries(ROUTINES)) {
  const corps = r.defs.map(extraire).join('\n');
  const src = 'async function (' + r.args.join(', ') + ') {\n' + corps + '\nreturn ' + r.appel + ';\n}';
  try { new Function('return (' + src + ')'); } catch (e) { throw new Error('la routine ' + nom + ' ne se compile pas : ' + e.message); }
  sortie += '  ' + nom + ': ' + JSON.stringify(src) + ',\n';
}
sortie += '};\n';
fs.writeFileSync(path.join(__dirname, '..', 'src', 'moteur', 'admin-routines.js'), sortie);
console.log('✓ admin-routines.js : ' + Object.keys(ROUTINES).join(', '));
