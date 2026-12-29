'use strict';
/* ══ LES AVIS DE L'APPLICATION, DANS SA BARRE D'ÉTAT (2026-12-29, sa capture : « je ne veux plus de ces messages en forme de bulle,
   on est censé être 100 % natif ») ══
   Une erreur ou une mise en garde partait en notification Windows (main.js, avis) ou en carte flottante (bulle.js). Elle prend
   maintenant la place de la barre d'état, au bas de la fenêtre, à plat, sur toute la largeur, avec un × pour la fermer.
   · la barre d'état n'est jamais couverte par un écran ancré : c'est le seul endroit du cadre toujours visible ;
   · une erreur reste 60 s, une mise en garde 15 s ; la suivante remplace la précédente ;
   · barre d'état masquée ou pas encore dessinée : la boîte de dialogue de Windows (une seule à la fois) — jamais perdue en silence ;
   · à l'écran de connexion : inscrite au journal seulement (rien n'est ouvert, il n'y a rien à sauver) ;
   · tout est inscrit dans bulles.log, comme avant. Les dépendances sont passées : tools/banc-avis-etat.js le joue sans Electron. */
const DUREE = { error: 60000, warning: 15000 };

// Joué DANS le cadre. Rend vrai si l'avis est affiché. ⚠ textContent seulement : un avis cite des noms saisis.
function poser(texte, genre, duree, fermer) {
  var st = document.getElementById('sz-statut');
  if (!st || !st.offsetHeight) return false;
  var el = document.getElementById('sz-avis-etat');
  if (!el) {
    el = document.createElement('div'); el.id = 'sz-avis-etat'; el.setAttribute('role', 'alert');
    el.appendChild(document.createElement('span')); el.appendChild(document.createElement('button'));
    el.firstChild.style.cssText = 'flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap';
    el.lastChild.type = 'button'; el.lastChild.textContent = '×';
    el.lastChild.style.cssText = 'flex:0 0 auto;width:24px;height:20px;padding:0;border:0;background:none;color:inherit;font:16px/1 inherit;cursor:pointer';
    el.lastChild.onclick = function () { clearTimeout(el._t); el.remove(); };
    document.body.appendChild(el);
  }
  el.style.cssText = 'position:fixed;left:0;right:0;bottom:0;height:' + st.offsetHeight + 'px;z-index:321;display:flex;align-items:center;gap:.6rem;'
    + 'padding:0 .5rem 0 .85rem;box-sizing:border-box;color:#ffffff;font:600 11.5px/1 "Segoe UI",system-ui,sans-serif;user-select:none;background:'
    + (genre === 'error' ? '#8f1d1d' : '#734500');
  el.firstChild.textContent = texte; el.firstChild.title = texte;
  el.lastChild.setAttribute('aria-label', fermer); el.lastChild.title = fermer;
  clearTimeout(el._t); el._t = setTimeout(function () { el.remove(); }, duree);
  return true;
}
const script = (texte, genre, fermer) => '(' + poser.toString() + ')(' + [texte, genre, DUREE[genre], fermer].map((v) => JSON.stringify(v)).join(',') + ')';

/** o : { cadre() → webContents|null, connexion() → bool, journal(genre, texte), dialogue(texte, genre) → Promise, attirer(), nettoyer(texte), fermer() } */
function creer(o) {
  let boite = false;
  return async (message, genre) => {
    if (genre !== 'error' && genre !== 'warning') return '';   // un succès, une information : la fenêtre du geste l'a déjà dit
    const t = o.nettoyer(message).replace(/^[⚠⛔🔒️\s]+/u, '');
    if (!t) return '';
    o.journal(genre, t);
    if (o.connexion()) return 'journal';
    let pose = false;
    try { const wc = o.cadre(); if (wc) pose = (await wc.executeJavaScript(script(t, genre, o.fermer()))) === true; } catch (e) { pose = false; }
    if (genre === 'error') { try { o.attirer(); } catch (e) {} }
    if (pose) return 'barre';
    if (boite) return 'journal';
    boite = true;
    try { await o.dialogue(t, genre); } catch (e) {} finally { boite = false; }
    return 'dialogue';
  };
}
module.exports = { creer, script, poser, DUREE };
