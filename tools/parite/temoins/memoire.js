'use strict';
/* Les témoins de la mémoire native : chaque faute DOIT faire rougir le banc memoire. Le cœur est GÉNÉRÉ (memoire-coeur.js). */
const K = 'src/moteur/memoire-coeur.js';
module.exports = [
  { ops: 'memoire:charger', nom: 'portée du client traitée comme celle du personnel', fichier: K, de: "const _isStaffScope = json.elg_scope === 'staff';", a: "const _isStaffScope = json.elg_scope !== 'anonymous';" },
  { ops: 'memoire:charger', nom: 'adresse locale du client écrasée', fichier: K, de: "const base = (hasAddrLocal && !hasAddrTurso) ? { ...u, ...loc } : u;", a: 'const base = u;' },
  { ops: 'memoire:charger', nom: 'configuration oubliée', fichier: K, de: "_lsSetOrig(lsKey, (_LOGO_RENOMMES[key] && _LOGO_RENOMMES[key][val]) || val);", a: '' },
  { ops: 'memoire:charger', nom: 'compteurs mal lus', fichier: K, de: "const value  = parseInt(row[1]?.value ?? row[1]) || 0;", a: 'const value = 0;' },
];
