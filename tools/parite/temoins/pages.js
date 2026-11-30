'use strict';
/* Les témoins des pages, liens et tableau de bord : chaque faute DOIT faire rougir le banc pages. Le cœur est GÉNÉRÉ
   (pages-coeur.js). */
const K = 'src/moteur/pages-coeur.js';
module.exports = [
  { ops: 'pages:faq:ecrire', nom: 'question non nettoyée', fichier: K, de: "const q=String(it.q||'').trim(), a=String(it.a||'').trim();", a: "const q=String(it.q||''), a=String(it.a||'').trim();" },
  { ops: 'pages:inbox:vider', nom: 'vider sans rien choisir', fichier: K, de: 'if (!vus.length) return { ok:true, n:0 };', a: '' },
  { ops: 'tableau:tuiles', nom: 'préférence non écrite par la page', fichier: 'src/moteur/site-env.js', de: 'if (c.effets && c.effets.prefEcrire) c.effets.prefEcrire(k, v); return true;', a: 'return true;' },
  { ops: 'tableau:lire', nom: 'droits du cœur non relus', fichier: 'src/moteur/site-env.js', de: 'for (const p of new Set(st.liste.concat((st.api && st.api.__droits) || [])))', a: 'for (const p of new Set(st.liste))' },
];
