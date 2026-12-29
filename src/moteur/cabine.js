'use strict';
/* ══ LA CABINE D'ESSAYAGE — CE QUE L'ENREGISTREMENT D'UNE FICHE EN EXIGE (porté de pont.js) ══
   _tnbAppel, _cabineTableau, _cabineRequise, _cabineVues, _cabineGarde — mêmes règles que la page (et que le serveur,
   lib-cabine.php). Sans photo du dos, rien n'est exigé (sa décision du 2026-11-29). */
const D = require('./donnees');

const CABINE_TETE = /chapeau|tuque|casquette|b[ée]ret|capeline|[ée]charpe|foulard|bandeau|turban|cache-cou/i;
const CABINE_EXEMPTE = /chaussur|soulier|botte|sandale|espadrille|sacs?|sacoche|bijou|accessoir|ceinture|lunette|montre/i;
const cabineRequise = (categorie, nom) => {
  const c = String(categorie || ''), n = String(nom || '');
  if (!c) return false;
  // (2026-12-03, sa règle : « un accessoire n'a pas besoin de la cabine d'essayage ») une catégorie exemptée l'est TOUJOURS, chapeau ou foulard compris
  return !CABINE_EXEMPTE.test(c);
};
/* (2026-12-29, sa règle : « pour les ensembles, la cabine d'essayage ne doit pas être obligatoire ») UN ENSEMBLE — ses pièces, ou sa catégorie :
   la cabine reste offerte, jamais exigée. Comme lib-cabine.php, cabine_ensemble. */
const cabineEnsemble = (p) => !!(p && ((p.ensemble && Array.isArray(p.ensemble.pieces) && p.ensemble.pieces.length) || /^(ensemble|coordonne|set)s?$/i.test(String(p.category || ''))));
const cabineVues = (v) => (String(v || '') === '6' ? '6' : 'fd');

// pont.js _tnbAppel : le relais The New Black (et la cabine), réponse illisible = « injoignable ».
async function tnbAppel(ctx, action, corps) {
  try {
    const r = await ctx.post('tnb-proxy.php?action=' + action, Object.assign({ action }, corps || {}));
    const j = r.json;
    if (!j) return { ok: false, motif: 'tnb_injoignable', detail: 'HTTP ' + r.status };
    if (!j.ok) return Object.assign({}, j, { ok: false, motif: j.motif || 'tnb_erreur', detail: j.error || ('HTTP ' + r.status) });
    return j;
  } catch (e) { return { ok: false, motif: 'tnb_injoignable', detail: String((e && e.message) || e) }; }
}

async function cabineTableau(ctx, face, dos, vues) {
  const t = await tnbAppel(ctx, 'cabineEtat', { face: String(face || ''), dos: String(dos || ''), vues: cabineVues(vues) });
  if (t && t.ok) return Object.assign({ ouverte: true }, t);
  if (t && t.motif === 'mannequin_absente') return { ok: true, ouverte: false };
  if (t && t.motif === 'empreinte') return { ok: true, ouverte: true, pret: false, photosManquantes: true, aFaire: !String(dos || '').trim() ? 1 : cabineVues(vues) === '6' ? 6 : 2 };
  return { ok: false, motif: (t && t.motif) || 'cabine_injoignable', detail: (t && (t.error || t.detail)) || '' };
}

/* LA CABINE LIVRÉE AVEC LE SITE (cabine/<m>/livres.json), rangée par la RÉFÉRENCE PUBLIQUE de la fiche ; null sans elle ou si la liste
   ne se lit pas. */
const refDe = (ctx, id) => { const p = (D.produits(ctx.magasin) || []).find((x) => x && String(x.id) === String(id)); return String((p && p.ref) || id || ''); };
async function livree(ctx, id, mannequin) {
  try {
    const garde = ctx.etat.cabLivres || (ctx.etat.cabLivres = {});
    if (!garde[mannequin]) {
      const d = String(await ctx.fichierSite('cabine/' + encodeURIComponent(mannequin) + '/livres.json'));
      garde[mannequin] = JSON.parse(Buffer.from(d.slice(d.indexOf(',') + 1), 'base64').toString('utf8')).produits || {};
    }
    const ref = refDe(ctx, id);
    const l = Object.prototype.hasOwnProperty.call(garde[mannequin], ref) ? garde[mannequin][ref] : null;
    return l && l.calques && Object.keys(l.calques).length ? l : null;
  } catch (e) { return null; }
}

/* (2026-12-28) LE VÊTEMENT QUE LA CABINE ESSAIE : la photo principale, sauf pour un ensemble dont l'image principale est un montage — ses
   pièces seules (ensemble.cabine). Comme lib-cabine.php, cabine_face_de. */
const faceDe = (p) => String((p && p.ensemble && p.ensemble.cabine) || (p && p.image) || '');
// pont.js _cabineGarde : null = rien n'est exigé, sinon le refus.
async function cabineGarde(ctx, d, id) {
  if (!cabineRequise(d.category, d.name)) return null;
  const mg = ctx.magasin;
  if (cabineEnsemble(d)) return null;
  try {
    const av = id ? D.produit(mg, String(id)) : null;
    if (av && cabineEnsemble(Object.assign({}, av, d))) return null;
    if (av) {
      const dosDe = (x) => String(x.photoDos || ((x.additionalImages && !Array.isArray(x.additionalImages)) ? (x.additionalImages.derriere || '') : '') || '');
      const pareil = (k) => !(k in d) || JSON.stringify(d[k] == null ? null : d[k]) === JSON.stringify(av[k] == null ? null : av[k]);
      const dosN = ('photoDos' in d || 'additionalImages' in d) ? dosDe(Object.assign({}, av, d)) : dosDe(av);
      // (2026-12-28) ni le nom, ni le passage d'un vêtement à un autre ne changent la cabine
      const N = Object.assign({}, av, d);
      if (faceDe(N) === faceDe(av) && (pareil('category') || cabineRequise(av.category, av.name)) && pareil('cabineVues') && dosN === dosDe(av)) return null;
    }
  } catch (e) { /* en cas de doute : la règle stricte */ }
  let dos = String(d.photoDos || '');
  if (!dos && d.additionalImages && !Array.isArray(d.additionalImages)) dos = String(d.additionalImages.derriere || '');
  if (!dos && id && !('photoDos' in d)) { try { dos = String((D.produit(mg, String(id)) || {}).photoDos || ''); } catch (e) { dos = ''; } }
  if (!dos.trim()) return null;
  let vues = d.cabineVues;
  if (!('cabineVues' in d) && id) { try { vues = (D.produit(mg, String(id)) || {}).cabineVues; } catch (e) { vues = null; } }
  const t = await cabineTableau(ctx, faceDe('ensemble' in d || !id ? d : Object.assign({}, D.produit(mg, String(id)) || {}, d)), dos, vues);
  if (!t.ok) return { ok: false, motif: 'cabine_injoignable', detail: t.detail || t.motif };
  if (!t.ouverte || t.pret) return null;
  if (id && t.mannequin && await livree(ctx, id, String(t.mannequin))) return null;   // déjà en boutique, livrée avec le site
  return { ok: false, motif: 'cabine_requise', aFaire: t.aFaire, photosManquantes: !!t.photosManquantes,
    faceReconnue: !!(t.face && t.face.reconnue), dosReconnue: !!(t.dos && t.dos.reconnue) };
}

module.exports = { faceDe, cabineEnsemble, cabineRequise, cabineVues, tnbAppel, cabineTableau, cabineGarde, livree };
