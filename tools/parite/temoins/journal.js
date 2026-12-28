'use strict';
/* Les témoins du journal : chaque faute DOIT faire rougir le banc journal. Le cœur est GÉNÉRÉ (journal-coeur.js). */
const K = 'src/moteur/journal-coeur.js';
module.exports = [
  { ops: 'journal:purger:acces', nom: 'rétention des accès ignorée', fichier: K, de: 'const keep = logs.filter(l => new Date(l.ts).getTime() > cut);', a: 'const keep = logs;' },
  { ops: 'journal:donnees', nom: 'impressions dans le désordre', fichier: K, de: 'const prints = pr.slice().sort((a,b)=>(b.at||0)-(a.at||0))', a: 'const prints = pr.slice()' },
  { ops: 'journal:verrous', nom: 'verrous ouverts à tous', fichier: K, de: "const journauxVerrousCoeur = async () => {\n    if (!_jSuper()) return { ok:false, motif:'droit' };", a: 'const journauxVerrousCoeur = async () => {' },
  { ops: 'journal:jsErreursVues', nom: 'erreurs déjà vues recomptées', fichier: K, de: 'if (!x || x.vu) return;', a: 'if (!x) return;' },
  { ops: 'journal:recherche', nom: 'recherche d’une lettre', fichier: K, de: 'if (q.length < 2) return { ok:true, q, tropCourt:true, total:0, groupes:[] };', a: '' },
  { ops: 'journal:appels', nom: 'période des appels non bornée', fichier: K, de: 'const d = Math.max(1, Math.min(365, parseInt(jours, 10) || 90));', a: 'const d = parseInt(jours, 10) || 90;' },
  { ops: 'journal:verrous', nom: 'administrateur général jugé sans son rôle', fichier: K, de: "const _jSuper = () => { try { return getSession() && getSession().role === 'superadmin'; } catch (e) { return false; } };", a: 'const _jSuper = () => { try { return !!getSession(); } catch (e) { return false; } };' },
  { ops: 'journal:stats', nom: 'préférence gardée au poste seulement', fichier: K, de: '    saveStaffUsers(users, users[idx]);\n    return true;', a: '    return true;' },
];
