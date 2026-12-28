'use strict';
/* Les témoins de la banque : chaque faute DOIT faire rougir le banc banque. Le cœur est GÉNÉRÉ (bankrec-coeur.js) : le
   fausser prouve que le banc voit une règle qui dériverait ; fausser l'environnement (banque.js) prouve qu'il voit
   un nom du site mal branché. */
const K = 'src/moteur/bankrec-coeur.js', D = 'src/moteur/domaines/banque.js';
module.exports = [
  // l'environnement
  { ops: 'banque:donnees', nom: 'sans le droit « bankrec »', fichier: D, de: "if (!(await ctx.droit('bankrec'))) return non('droit');", a: '' },
  { ops: 'banque:creer', nom: 'tout le monde administrateur général', fichier: D, de: "return !s || s.role === 'superadmin';", a: 'return true;' },
  { ops: 'banque:creer', nom: 'réponse sans attendre le verdict', fichier: D, de: "if (r.ok !== false) { const v = await B._verdictEnvoi(); if (v && v.ok === false) return v; }", a: 'B._verdictEnvoi();' },
  { ops: 'banque:creer', nom: 'envoi sans la version attendue', fichier: D, de: "C().turso('set_config', { key, value, attendu })", a: "C().turso('set_config', { key, value })" },
  { ops: 'banque:creer', nom: 'refus muet (pas d’avis)', fichier: D, de: 'if (c.avis) c.avis(m, genre, duree);', a: '' },
  { ops: 'banque:creer', nom: 'hasard du système au lieu du moteur', fichier: D, de: 'MathMoteur.random = () => C().aleatoire();', a: '' },
  { ops: 'banque:donnees', nom: 'purge sans le serveur', fichier: D, de: "setConfig: (key, value) => ECR.fiable(C(), 'set_config', { key, value }, 'configuration : ' + key),", a: 'setConfig: async () => {},' },
  { ops: 'banque:importer', nom: 'importer : toujours Square', fichier: D, de: "String(quoi) === 'depenses' ? '_banqueImporterDepenses' : '_banqueImporterSquare'", a: "'_banqueImporterSquare'" },
  // le cœur
  { ops: 'banque:donnees', nom: 'purge à 7 ans', fichier: K, de: 'const threshold = CY() - RETAIN;', a: 'const threshold = CY() - RETAIN - 1;' },
  { ops: 'banque:donnees', nom: 'année demandée absente du choix', fichier: K, de: 'if (annees.indexOf(annee) < 0) annees.unshift(annee);', a: '' },
  { ops: 'banque:entree', nom: 'verrou ignoré', fichier: K, de: "if (rec.status === 'locked') return _refus('verrouille');", a: '' },
  { ops: 'banque:entree', nom: 'montant non converti', fichier: K, de: "amount: parseFloat(d.amount) || 0, type: String(d.type || ''),", a: "amount: d.amount, type: String(d.type || '')," },
  { ops: 'banque:creer', nom: 'créer sans être super', fichier: K, de: "const _banqueCreer = (annee, label) => {\n    if (!_estSuper()) return _refus('droit');", a: 'const _banqueCreer = (annee, label) => {' },
  { ops: 'banque:entree-jeter', nom: 'dépôt laissé apparié', fichier: K, de: "    if (e && e.matchedPayoutId) {\n      const p = rec.squarePayouts.find(x => x.id === e.matchedPayoutId);\n      if (p) { p.status = 'unmatched'; p.matchedEntryId = null; }", a: "    if (e && e.matchedPayoutId) {\n      const p = rec.squarePayouts.find(x => x.id === e.matchedPayoutId);" },
  { ops: 'banque:desapparier', nom: 'désapparier : dépôt laissé lié', fichier: K, de: "    const p = rec.squarePayouts.find(x => x.id === e.matchedPayoutId);\n    if (p) { p.status = 'unmatched'; p.matchedEntryId = null; }\n    e.status = 'unmatched';", a: "    e.status = 'unmatched';" },
  { ops: 'banque:completer', nom: 'complétée malgré l’écart', fichier: K, de: "g.rec.status = s.isBalanced ? 'completed' : 'in_progress';", a: "g.rec.status = 'completed';" },
  { ops: 'banque:completer', nom: 'équilibre au dollar près', fichier: K, de: 'isBalanced:      Math.abs(diff) < 0.01,', a: 'isBalanced:      Math.abs(diff) < 1,' },
  { ops: 'banque:verrouiller', nom: 'verrou sans date', fichier: K, de: 'g.rec.lockedAt = NOW();', a: '' },
  { ops: 'banque:importer', nom: 'Square importé deux fois', fichier: K, de: 'if (dejaMois.has(m)) { deja++; return; }', a: '' },
  { ops: 'banque:importer', nom: 'Square : brut au lieu du net', fichier: K, de: 'const net = brut - frais;', a: 'const net = brut;' },
  { ops: 'banque:importer', nom: 'dépenses importées deux fois', fichier: K, de: 'if (deja.has(e.id)) return;', a: '' },
  { ops: 'banque:importer', nom: 'dépense en entrée positive', fichier: K, de: 'amount: parseFloat((-sortie).toFixed(2)),', a: 'amount: parseFloat((sortie).toFixed(2)),' },
  { ops: 'banque:importer', nom: 'dépense sans la TVQ', fichier: K, de: ' + (parseFloat(e.tvq) || 0);', a: ';' },
  { ops: 'banque:creer', nom: '409 : la copie locale gardée', fichier: K, de: "          try { TursoDB.setLocalOnly ? TursoDB.setLocalOnly(LS(y), actuel) : localStorage.setItem(LS(y), actuel); } catch (e2) {}", a: '' },
  { ops: 'banque:creer', nom: 'version confirmée non retenue', fichier: K, de: '        _conf[y] = courant;', a: '' },
];
