'use strict';
/* ══ LE DOMAINE CABINE D'ESSAYAGE (étape 3) — RÉÉCRIT d'après pont.js cabine* (sa décision : réécriture complète) ══
   Tout se décide au SERVEUR (tnb-proxy.php, actions cabine*) : le prix, les photos reconnues, ce qui est déjà payé ; le
   moteur porte les demandes. Les réglages et les articles se lisent au point PUBLIC de la boutique (cabine-vitrine.php,
   sans témoins, sans cache) : la fenêtre voit ce que voient les clientes. Les CALQUES se calculent au poste (gratuit). */
const { non } = require('../outils');
const D = require('../donnees');
const PE = require('../produits-ecriture');
const ECR = require('../ecritures');
const C = require('../cabine');

const msg = (e) => String((e && e.message) || e);
const cfgApparence = (ctx) => ctx.droit('config-appearance');

/* pont.js _imageChargee (la partie lecture) : une adresse https relue en donnée ; autre chose qu'une image : photo_format. */
async function chargeable(ctx, src) {
  let d = String(src || '');
  if (/^https:\/\//i.test(d)) d = await PE.relireObjet(ctx, d);
  if (!/^data:image\//i.test(d)) throw new Error('photo_format');
  return d;
}

/* pont.js _cabApercu : la vignette telle que la boutique la montre (la base de la mannequin, l'essayage sans son vert),
   gardée par essai|mannequin|angle (40 au plus) ; un échec n'est pas gardé et rend ''. */
function cabApercu(ctx, essai, mannequin, angle) {
  const cache = ctx.etat.cabApercus || (ctx.etat.cabApercus = new Map());
  const cle = essai + '|' + mannequin + '|' + angle;
  if (cache.has(cle)) return cache.get(cle);
  const p = (async () => {
    try {
      const base = await ctx.fichierSite('cabine/' + encodeURIComponent(mannequin) + '/base-' + encodeURIComponent(angle) + '.webp');
      if (!/^data:image\//i.test(String(base || ''))) throw new Error('photo_format');
      const ess = await chargeable(ctx, essai);
      const r = await ctx.images.cabApercu(base, ess);
      if (!r || r.err != null) throw new Error((r && r.err) || 'echec');
      return r.image;
    } catch (er) { cache.delete(cle); return ''; }
  })();
  cache.set(cle, p);
  if (cache.size > 40) cache.delete(cache.keys().next().value);
  return p;
}

/* Le type d'un article, comme lib-cabine.php (cabine_type_de) : choisi, sinon tiré du nom, sinon de la catégorie. Un haut DE
   DESSUS se porte sur la mannequin habillée, le reste sur la mannequin en tenue de sport (règle de la boutique). */
const TYPES_MOTS = [['cardigan', /cardigan|gilet/i], ['veston', /veston|blazer/i], ['manteau', /manteau|veste|imper|trench|parka|anorak/i], ['camisole', /camisole|d[ée]bardeur/i],
  ['chemise', /chemise|chemisier/i], ['blouse', /blouse|tunique/i], ['chandail', /chandail|pull|tricot|sweat|coton ouat/i], ['t-shirt', /t-?shirt|tee|maillot/i]];
const deDessus = (s) => {
  const t = String(s.type || '').trim().toLowerCase() || (TYPES_MOTS.find((x) => x[1].test(String(s.nom || ''))) || [])[0]
    || (/^manteaux\b/.test(String(s.categorie || '')) ? 'manteau' : 'haut');
  return t === 'manteau' || t === 'veston' || t === 'cardigan';
};
/* ⚠ (cabine.js, livree) (2026-12-28, « ces deux articles sont déjà en cabine et ne sont pas indiqués ») livres.json est rangé par la RÉFÉRENCE PUBLIQUE de la fiche
   (p.ref), pas par son identifiant interne : la boutique ne connaît que la référence. */
/* La cabine livrée d'une fiche (par sa référence) : ses angles et leurs vignettes ; null si elle n'en a pas ou si la liste ne se lit pas. */
async function cabLivree(ctx, s, mannequin) {
  try {
    const l = await C.livree(ctx, s.id, mannequin);
    if (!l) return null;
    const dessus = deDessus({ type: s.type || l.type, nom: s.nom, categorie: s.categorie });
    const angles = await Promise.all(Object.keys(l.calques).sort().map(async (angle) => {
      const cu = String(Object.values(l.calques[angle] || {})[0] || '');
      return { angle, image: (cu && await cabPorte(ctx, cu, angle, dessus)) || '' };
    }));
    return angles.length ? { angles } : null;
  } catch (e) { return null; }
}
// la découpe v10 et les suivantes : contour net, brins entiers — jamais rognée à l'affichage
const decoupeNette = (u) => Number((/-v(\d+)-/.exec(String(u || '')) || [])[1] || 0) >= 10;
/* La vignette d'un angle DÉJÀ DÉCOUPÉ : la mannequin de la boutique et le calque de la boutique (images-cabine.js, CAB_PORTE). */
function cabPorte(ctx, calque, angle, dessus) {
  const cache = ctx.etat.cabPortes || (ctx.etat.cabPortes = new Map());
  const cle = calque + '|' + angle + '|' + (dessus ? 1 : 0);
  if (cache.has(cle)) return cache.get(cle);
  const p = (async () => {
    try {
      const v = await (ctx.etat.cabMannequin || (ctx.etat.cabMannequin = regLire(ctx)));
      const lire = (u) => (/^https:\/\//i.test(String(u || '')) ? chargeable(ctx, u) : ctx.fichierSite(String(u || '')));
      const base = (!dessus && (v.basesSport || {})[angle]) || (v.bases || {})[angle];
      if (!base) return '';
      const sil = (v.silhouettes || {})[angle];
      const r = await ctx.images.cabPorte(await lire(base), sil ? await lire(sil) : '', await lire(calque), 1264, decoupeNette(calque));
      if (!r || r.err != null) throw new Error((r && r.err) || 'echec');
      return r.image;
    } catch (er) { cache.delete(cle); ctx.etat.cabMannequin = null; return ''; }
  })();
  cache.set(cle, p);
  if (cache.size > 40) cache.delete(cache.keys().next().value);
  return p;
}

/* LES PHOTOS DE CABINE DANS LA PHOTOTHÈQUE (2026-12-28, sa demande), sous leur nom, liées à la fiche : chaque angle découpé, sur la
   mannequin de la boutique, en pleine taille. Ce qui y est déjà (même découpe) n'est pas refait. En arrière-plan, gratuit. */
const NOM_ANGLE = { a000: 'face', a060: 'angle 60°', a120: 'angle 120°', a180: 'dos', a240: 'angle 240°', a300: 'angle 300°' };
const dosFiche = (p) => String(p.photoDos || ((p.additionalImages && !Array.isArray(p.additionalImages)) ? (p.additionalImages.derriere || '') : '') || '');
async function rangerFiche(ctx, p, calques, v) {
  const PH = require('../photos-donnees'), DOS = { a120: 1, a180: 1, a240: 1 }, d = dosFiche(p), deja = PH.cabinesDe(ctx, p.id);
  let n = 0;
  const lire = (u) => (/^https:\/\//i.test(String(u || '')) ? chargeable(ctx, u) : ctx.fichierSite(String(u || '')));
  const dessus = deDessus({ type: p.cabineType, nom: p.name, categorie: p.category });
  for (const angle of Object.keys(calques || {})) {
    const cq = calques[angle] || {}, cu = String(cq[(DOS[angle] && d) ? d : String(p.image || '')] || cq[Object.keys(cq)[0]] || '');
    if (!cu || deja.some((x) => x.cabine.angle === angle && x.cabine.calque === cu && x.cabine.rendu === 2)) continue;
    const base = (!dessus && (v.basesSport || {})[angle]) || (v.bases || {})[angle], sil = (v.silhouettes || {})[angle];
    if (!base) continue;
    try {
      const r = await ctx.images.cabPorte(await lire(base), sil ? await lire(sil) : '', await lire(cu), 1264, decoupeNette(cu));
      if (!r || r.err != null) throw new Error((r && r.err) || 'echec');
      if ((await PH.cabineRanger(ctx, p, { angle, nom: NOM_ANGLE[angle] || angle, calque: cu, image: r.image })).ok) n++;
    } catch (e) { console.warn('[cabine] photo non rangée :', p.id, angle, msg(e)); }
  }
  if (Object.keys(calques || {}).length) for (const x of deja) if (!calques[x.cabine.angle]) await PH.cabineRetirer(ctx, x.id);
  return n;
}
/* Les fiches données (toutes, sans liste), 20 à la fois : leurs calques lus d'un appel. Un passage à la fois. */
function rangerCabines(ctx, fiches) {
  const tour = (ctx.etat.cabRangement || Promise.resolve()).then(async () => {
    if (!require('../photos-donnees').lire(ctx.magasin).charge) return 0;   // liste pas encore lue : rien ne s'y ajoute à l'aveugle
    if (!fiches) ctx.etat.cabRange = true;
    const l = (fiches || D.produits(ctx.magasin) || []).filter((p) => p && C.cabineRequise(p.category, p.name) && /^https:/.test(String(p.image || '')) && /^(https:|$)/.test(dosFiche(p)));
    let n = 0, v = null;
    for (let i = 0; i < l.length; i += 20) {
      const lot = l.slice(i, i + 20), r = await ctx.get('cabine-vitrine.php?' + lot.map((p) => 'f[]=' + encodeURIComponent(p.image) + '&d[]=' + encodeURIComponent(dosFiche(p))).join('&') + '&t=' + ctx.maintenant());
      const j = r.illisible ? null : r.json;
      if (!j || !j.ok || !Array.isArray(j.paires)) throw new Error('réponse illisible');
      for (let k = 0; k < lot.length; k++) {
        let cq = j.paires[k] || {};
        if (!Object.keys(cq).length) { const lv = await C.livree(ctx, lot[k].id, String(j.version || '')); cq = (lv && lv.calques) || {}; }   // livrée avec le site
        if (!Object.keys(cq).length) continue;
        v = v || await regLire(ctx);
        n += await rangerFiche(ctx, lot[k], cq, v);
      }
    }
    return n;
  }).catch((e) => { console.warn('[cabine] photos à ranger :', msg(e)); return 0; });
  ctx.etat.cabRangement = tour;
  return tour;
}

// pont.js _cabRegLire : les réglages tels que la boutique les reçoit (cabine-vitrine.php, sans cache).
async function regLire(ctx) {
  const r = await ctx.get('cabine-vitrine.php?ids=&t=' + ctx.maintenant());
  const j = r.illisible ? null : r.json;
  if (!j || !j.ok) throw new Error('HTTP ' + r.status);
  return j;
}
async function reglagesDonnees(ctx) {
  if (!(await ctx.session())) return non('session');
  if (!(await cfgApparence(ctx)) && !(await ctx.droit('products'))) return non('droit');
  try {
    const j = await regLire(ctx);
    return { ok: true, ouverte: !!j.ouverte, version: j.version || '', reglages: j.reglages || {}, peutModifier: !!(await ctx.droit('config-appearance:edit')),
      origine: ctx.origine() };
  } catch (e) { return { ok: false, motif: 'serveur', detail: msg(e) }; }
}

module.exports = {
  /* L'état de la cabine pour une fiche : exigée ou non (vêtements et accessoires de tête), puis le tableau du serveur ;
     chaque angle montré comme en boutique (l'essayage brut reste dans imageBrute). */
  /* (2026-12-28, « cet article est déjà en cabine et on ne le voit pas ici ») LES CABINES LIVRÉES AVEC LE SITE (cabine/<m>/livres.json :
     trois articles préparés avant l'application) ne sont pas au registre des essayages : la boutique et l'inventaire les lisaient,
     la fiche les croyait absentes. Même règle que cabine-vitrine.php : elles ne servent que si le registre n'a aucun calque. */
  'cabine:etat': async (ctx, saisie) => {
    if (!(await ctx.session())) return non('session');
    const s = saisie || {};
    const requise = C.cabineRequise(s.categorie, s.nom);
    if (!requise && !s.toujours) return { ok: true, requise: false };
    const t = await C.cabineTableau(ctx, s.face, s.dos, s.vues);
    if (t && t.ok && t.mannequin && Array.isArray(t.angles)) {
      await Promise.all(t.angles.map(async (a) => {
        if (!a || !a.image || !a.angle) return;
        // découpé : la même image que la boutique ; pas encore : l'essayage dont le vert est retiré
        const cq = (t.calques || {})[a.angle] || {}, DOS = { a120: 1, a180: 1, a240: 1 };
        const cu = a.etat === 'reussi' ? (cq[(DOS[a.angle] && s.dos) ? s.dos : s.face] || cq[Object.keys(cq)[0]] || '') : '';
        const ap = (cu && await cabPorte(ctx, String(cu), String(a.angle), deDessus(s)))
          || await cabApercu(ctx, String(a.image), String(t.mannequin), String(a.angle));
        if (ap) { a.imageBrute = a.image; a.image = ap; }
      }));
    }
    const livree = s.id && t && t.ok && !t.pret && t.mannequin && !Object.keys(t.calques || {}).length ? await cabLivree(ctx, s, String(t.mannequin)) : null;
    return Object.assign({ requise }, t, livree ? { livree } : {});
  },
  // Des photos du Studio faites AVANT le registre : l’administrateur général les reconnaît (le serveur décide).
  'cabine:attester': async (ctx, saisie) => {
    if (!(await ctx.session())) return non('session');
    const s = saisie || {};
    const r = await C.tnbAppel(ctx, 'cabineAttester', { face: String(s.face || ''), dos: String(s.dos || '') });
    return r && r.ok ? r : { ok: false, motif: (r && r.motif) || 'echec', detail: (r && (r.error || r.detail)) || '' };
  },
  // Un essayage COÛTE : droit du Studio, prix ANNONCÉ exigé ; « en cours » ailleurs : on le suit.
  'cabine:essayer': async (ctx, saisie) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('photos:edit'))) return non('droit');
    const s = saisie || {};
    if (s.prixAnnonce == null || !isFinite(Number(s.prixAnnonce))) return non('prix_non_annonce');
    const r = await C.tnbAppel(ctx, 'cabineEssayer', { face: String(s.face || ''), dos: String(s.dos || ''), angle: String(s.angle || ''),
      prixAnnonce: Number(s.prixAnnonce), produit: String(s.produit || ''), reprise: s.reprise ? true : undefined, vues: C.cabineVues(s.vues) });
    if (r && r.ok) return r;
    if (r && r.motif === 'en_cours' && r.id) return { ok: true, suivre: true, id: String(r.id) };
    return { ok: false, motif: (r && r.motif) || 'echec', detail: (r && (r.error || r.detail)) || '', prixReel: r && r.prixReel };
  },
  // L'état d'un essayage lancé — sans l'image : le tableau du serveur donne son adresse gardée.
  'cabine:suivre': async (ctx, saisie) => {
    if (!(await ctx.session())) return non('session');
    const id = String((saisie && saisie.id) || '');
    if (!/^[A-Za-z0-9_-]{4,80}$/.test(id)) return non('id');
    const e = await C.tnbAppel(ctx, 'etat', { id });
    if (!e.ok) return { ok: false, motif: e.motif || 'tnb_echec', detail: e.detail || e.error || '', termine: e.etat === 'failed' };
    return { ok: true, etat: e.etat || '', termine: e.etat === 'succeeded', garde: e.garde || '', rate: e.cabineRate || null };
  },
  // Rejeter À LA MAIN un essayage raté (gratuit) ; ouvre UNE reprise, payante.
  'cabine:rejeter': async (ctx, saisie) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('photos:edit'))) return non('droit');
    const s = saisie || {};
    const hex = (v) => /^[0-9a-f]{64}$/.test(String(v || ''));
    if (!hex(s.face) || !hex(s.dos)) return non('empreinte');
    const r = await C.tnbAppel(ctx, 'cabineRejeter', { face: String(s.face), dos: String(s.dos), angle: String(s.angle || ''), motif: String(s.motif || '').slice(0, 120) });
    if (r && r.ok) return { ok: true, repriseDisponible: !!r.repriseDisponible };
    return { ok: false, motif: (r && r.motif) || 'echec', detail: (r && (r.error || r.detail)) || '' };
  },
  'cabine:reglages': (ctx) => reglagesDonnees(ctx),
  /* Écrire les réglages : types (40), superpositions entre types connus (sans doublon), fond par défaut et fonds
     programmés (nos adresses ou un fond livré ; une période annuelle MM-JJ ou des dates précises), textes sans balises ;
     ouvrir / fermer (la mannequin « ferme ») seulement si l'état change ; puis relus. */
  'cabine:reglages:ecrire': async (ctx, saisie) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('config-appearance:edit'))) return non('droit');
    const s = saisie || {}, mot = (x) => String(x == null ? '' : x).trim().toLowerCase().slice(0, 30);
    const types = Array.from(new Set((Array.isArray(s.types) ? s.types : []).map(mot).filter((x) => /^[\p{L}0-9 -]{1,30}$/u.test(x)))).slice(0, 40);
    if (!types.length) return non('types_vides');
    const sup = (Array.isArray(s.superpositions) ? s.superpositions : []).map((p) => [mot(p && p[0]), mot(p && p[1])])
      .filter(([a, b]) => a && b && a !== b && types.includes(a) && types.includes(b));
    const vu = new Set(), paires = sup.filter(([a, b]) => { const k = [a, b].sort().join('|'); if (vu.has(k)) return false; vu.add(k); return true; });
    const url = (u) => /^https:\/\/(photos|cdn)\.sandriza\.com\/[A-Za-z0-9/_.-]+\.(webp|png|jpe?g)$/.test(String(u || ''))
      || /^cabine\/fonds\/[a-z0-9-]+\.(webp|jpg)$/.test(String(u || ''));
    const MD = '(0[1-9]|1[0-2])-(0[1-9]|[12]\\d|3[01])';
    const annuel = (d) => new RegExp('^' + MD + '$').test(String(d || '')), precis = (d) => new RegExp('^20\\d\\d-' + MD + '$').test(String(d || ''));
    const fonds = (Array.isArray(s.fonds) ? s.fonds : []).filter((f) => f && url(f.image)
        && ((annuel(f.debut) && annuel(f.fin)) || (precis(f.debut) && precis(f.fin) && String(f.debut) <= String(f.fin)))).slice(0, 30)
      .map((f) => ({ nom: String(f.nom || '').trim().slice(0, 40), image: String(f.image), debut: String(f.debut), fin: String(f.fin), promo: !!f.promo, actif: f.actif !== false }));
    const tx = {}, t0 = s.textes || {};
    [['titreFr', 60], ['titreEn', 60], ['sousFr', 200], ['sousEn', 200]].forEach(([k, n]) => { const v = String(t0[k] || '').replace(/<[^>]*>/g, '').trim().slice(0, n); if (v) tx[k] = v; });
    const valeur = { types, superpositions: paires, fond: url(s.fond) ? String(s.fond) : 'studio', fonds, textes: tx };
    try {
      await ECR.fiable(ctx, 'set_config', { key: 'cabine_reglages', value: JSON.stringify(valeur) }, 'configuration : cabine_reglages');
      if (typeof s.ouverte === 'boolean') {
        const avant = await regLire(ctx);
        if (!!avant.ouverte !== s.ouverte) await ECR.fiable(ctx, 'set_config', { key: 'cabine_mannequin', value: s.ouverte ? '' : 'ferme' }, 'configuration : cabine_mannequin');
      }
    } catch (e) { return { ok: false, motif: 'nuage', detail: msg(e) }; }
    try { if (ctx.effets && ctx.effets.journalPersonnel) ctx.effets.journalPersonnel('action', 'Cabine d’essayage : réglages enregistrés' + (typeof s.ouverte === 'boolean' ? (s.ouverte ? ' (ouverte)' : ' (FERMÉE)') : '') + '.', { section: 'config' }); } catch (e) {}
    return reglagesDonnees(ctx);
  },
  /* Les articles de la cabine : chaque vêtement ou accessoire de tête actif, et ce que la boutique en montre (face + dos,
     6 angles, ou pas encore préparé) — lu au point public, par lots de 24. Lecture seule. */
  'cabine:articles': async (ctx, mode) => {
    if (!(await ctx.session())) return non('session');
    if (!(await cfgApparence(ctx)) && !(await ctx.droit('products'))) return non('droit');
    /* (2026-12-27) 'photos' : l'état de TOUTES les fiches (en préparation ou inactives comprises), demandé par leurs photos — l'indicateur
       et le filtre de l'inventaire. Une fiche sans dos a la cabine de face (2026-12-28). */
    if (mode === 'photos') {
      const dosDe = (p) => String(p.photoDos || ((p.additionalImages && !Array.isArray(p.additionalImages)) ? (p.additionalImages.derriere || '') : '') || '');
      const l = (D.produits(ctx.magasin) || []).filter((p) => p && C.cabineRequise(p.category, p.name)).map((p) => ({ id: String(p.id), ref: String(p.ref || p.id), f: String(p.image || ''), d: dosDe(p), n: 0 }));
      const avec = l.filter((x) => /^https:/.test(x.f) && (!x.d || /^https:/.test(x.d)));
      try {
        for (let i = 0; i < avec.length; i += 20) {
          const lot = avec.slice(i, i + 20), q = lot.map((x) => 'f[]=' + encodeURIComponent(x.f) + '&d[]=' + encodeURIComponent(x.d) + '&i[]=' + encodeURIComponent(x.ref)).join('&');
          const r = await ctx.get('cabine-vitrine.php?etats=1&' + q + '&t=' + ctx.maintenant()), j = r.illisible ? null : r.json;
          if (!j || !j.ok || !Array.isArray(j.etats)) return { ok: false, motif: 'serveur' };
          lot.forEach((x, k) => { x.n = Number(j.etats[k]) || 0; });
        }
      } catch (e) { return { ok: false, motif: 'serveur', detail: msg(e) }; }
      return { ok: true, prets: l.filter((x) => x.n > 0).map((x) => x.id), sans: l.filter((x) => !x.n).map((x) => x.id) };
    }
    const tous = (D.produits(ctx.magasin) || []).filter((p) => p && p.active && C.cabineRequise(p.category, p.name));
    const lignes = [];
    try {
      for (let i = 0; i < tous.length; i += 24) {
        const lot = tous.slice(i, i + 24);
        const r = await ctx.get('cabine-vitrine.php?ids=' + encodeURIComponent(lot.map((p) => p.ref || p.id).join(',')) + '&t=' + ctx.maintenant());
        if (r.illisible) throw new Error('réponse illisible');
        const j = r.json;
        lot.forEach((p) => {
          const c = (j && j.produits && j.produits[p.ref || p.id]) || null;
          lignes.push({ id: String(p.id), nom: String(p.name || ''), categorie: String(p.category || ''), image: String(p.image || ''),
            etat: c ? (c.rotation ? '6' : (c.calques || {}).a180 ? 'fd' : 'f') : 'non', angles: c ? Object.keys(c.calques || {}).length : 0, type: c ? String(c.type || '') : '' });
        });
      }
    } catch (e) { return { ok: false, motif: 'serveur', detail: msg(e) }; }
    return { ok: true, lignes, prets: lignes.filter((x) => x.etat !== 'non').length, total: lignes.length };
  },
  // Un FOND choisi au poste : normalisé (sinon tel quel), déposé dans nos photos (divers) ; son adresse revient.
  'cabine:fond:deposer': async (ctx, dataUrl) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('config-appearance:edit'))) return non('droit');
    if (!/^data:image\/(jpeg|png|webp);base64,/.test(String(dataUrl || ''))) return non('photo_format');
    try {
      let d = String(dataUrl);
      try { d = await ctx.images.normaliser(d); } catch (e) { /* telle quelle */ }
      const u = await PE.deposerSiDonnee(ctx, d, 'divers');
      if (!u || String(u).indexOf('data:') === 0) return non('stockage');
      return { ok: true, url: String(u) };
    } catch (e) { return { ok: false, motif: 'stockage', detail: msg(e) }; }
  },
  /* (2026-12-28, « tu étais censé l'avoir corrigé partout ») LES CALQUES D'UNE DÉCOUPE PRÉCÉDENTE SE REFONT D'EUX-MÊMES, une fiche à
     la fois, sans ouvrir chaque fiche. Une fois par séance de l'application, en arrière-plan ; gratuit. */
  'cabine:rafraichir': async (ctx) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('photos:edit'))) return non('droit');
    if (ctx.etat.cabRafraichi) { if (ctx.etat.cabRafraichi === true && !ctx.etat.cabRange) rangerCabines(ctx); return { ok: true, n: 0 }; }
    ctx.etat.cabRafraichi = 'cours';
    const dosDe = (p) => String(p.photoDos || ((p.additionalImages && !Array.isArray(p.additionalImages)) ? (p.additionalImages.derriere || '') : '') || '');
    const l = (D.produits(ctx.magasin) || []).filter((p) => p && C.cabineRequise(p.category, p.name))
      .map((p) => ({ p, f: String(p.image || ''), d: dosDe(p) })).filter((x) => /^https:/.test(x.f) && (!x.d || /^https:/.test(x.d)));
    const aFaire = [];
    try {
      for (let i = 0; i < l.length; i += 20) {
        const lot = l.slice(i, i + 20), q = lot.map((x) => 'f[]=' + encodeURIComponent(x.f) + '&d[]=' + encodeURIComponent(x.d)).join('&');
        const r = await ctx.get('cabine-vitrine.php?etats=1&' + q + '&t=' + ctx.maintenant()), j = r.illisible ? null : r.json;
        if (!j || !j.ok || !Array.isArray(j.vieux)) throw new Error('réponse illisible');
        lot.forEach((x, k) => { if (Number(j.vieux[k]) > 0) aFaire.push(x); });
      }
    } catch (e) { ctx.etat.cabRafraichi = false; return { ok: false, motif: 'serveur', detail: msg(e) }; }
    (async () => {
      for (const x of aFaire) {
        const v = x.p.colorVariants || {}, autres = (Array.isArray(x.p.colors) ? x.p.colors : []).slice(1).map((c) => ({ face: String((v[c] && (v[c].main || v[c].principale)) || ''), dos: '' }));
        try { await module.exports['cabine:calquer'](ctx, { face: x.f, dos: x.d, vues: '6', couleurs: [{ face: x.f, dos: x.d }].concat(autres) }); }
        catch (e) { console.warn('[cabine] calque à refaire :', msg(e)); }
      }
      ctx.etat.cabRafraichi = true;
      await rangerCabines(ctx);
    })();
    return { ok: true, n: aFaire.length };
  },
  /* LES CALQUES : pour chaque essayage RÉUSSI et chaque photo de couleur publiée, le calque du vêtement porté recoloré
     sur la photo de CETTE couleur ; les angles de dos se calent sur la photo du dos. Ce qui est déjà fait n'est pas
     refait ; un angle sans silhouette est refusé ; le calque d'un angle se calcule une fois. Gratuit. */
  'cabine:calquer': async (ctx, saisie) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('photos:edit'))) return non('droit');
    const s = saisie || {};
    const t = await C.cabineTableau(ctx, s.face, s.dos, s.vues);
    if (!t.ok) return { ok: false, motif: t.motif || 'cabine_injoignable', detail: t.detail || '' };
    if (!t.ouverte || !t.empreintes) return { ok: true, faits: 0, restants: 0 };
    const couleurs = [{ face: String(s.face || ''), dos: String(s.dos || '') }];
    (Array.isArray(s.couleurs) ? s.couleurs : []).slice(1).forEach((c) => { const m = String((c && c.face) || ''); if (m) couleurs.push({ face: m, dos: String((c && c.dos) || '') }); });
    const DOS = { a120: 1, a180: 1, a240: 1 };
    const sil = new Set(t.silhouettes || []);
    const travail = [];
    (t.angles || []).filter((a) => a.etat === 'reussi').forEach((a) => {
      couleurs.forEach((c) => {
        const photo = (DOS[a.angle] && c.dos) ? c.dos : c.face;
        if (!/^https:\/\//.test(photo)) return;
        if (((t.calques || {})[a.angle] || {})[photo]) return;
        travail.push({ angle: a.angle, photo });
      });
    });
    let faits = 0; const refus = [];
    const parAngle = {}, cles = [];
    const leve = (r) => { if (!r || r.err != null) throw new Error((r && r.err) || 'echec'); return r; };
    try {
      for (const w of travail) {
        if (!sil.has(w.angle)) { refus.push({ angle: w.angle, motif: 'silhouette_absente' }); continue; }
        try {
          if (!parAngle[w.angle]) {
            const src = await C.tnbAppel(ctx, 'cabineSources', { face: t.empreintes.face, dos: t.empreintes.dos, angle: w.angle });
            if (!src || !src.ok) { refus.push({ angle: w.angle, motif: (src && src.motif) || 'echec' }); parAngle[w.angle] = 'non'; continue; }
            const cle = 'cab' + (ctx.etat.cabN = (ctx.etat.cabN || 0) + 1);
            cles.push(cle);
            const c = leve(await ctx.images.cabCalque(cle, src.essai, src.reference, src.silhouette));
            parAngle[w.angle] = { cle, part: c.part };
          }
          if (parAngle[w.angle] === 'non') continue;
          const photo = await PE.relireObjet(ctx, w.photo);
          const k = leve(await ctx.images.cabCalibrer(parAngle[w.angle].cle, photo));
          const r = await C.tnbAppel(ctx, 'cabineCalque', { face: t.empreintes.face, dos: t.empreintes.dos, angle: w.angle, photo: w.photo,
            part: parAngle[w.angle].part, image: k.image, algo: 10 });   // 2 : la couleur ne compte plus le fond de la photo ; 3 : les franges gardées ; 4 : le fond du studio retiré entre les brins ; 5 : l'incrustation (vraie Kalahari) ; 6 : contour nettoyé ; 7 : le tissu sombre lu à la clarté ; 8 : les brins sombres sans voile ni point clair
          if (r && r.ok) faits++; else refus.push({ angle: w.angle, motif: (r && r.motif) || 'echec' });
        } catch (e) { refus.push({ angle: w.angle, motif: 'echec', detail: msg(e) }); }
      }
    } finally { if (cles.length) { try { await ctx.images.cabOublier(cles); } catch (e) {} } }
    if (faits && ctx.etat.cabRafraichi !== 'cours') { const p = (D.produits(ctx.magasin) || []).find((x) => x && String(x.image || '') === String(s.face || '')); if (p) rangerCabines(ctx, [p]); }
    return { ok: true, faits, restants: travail.length - faits, refus };
  },
};
