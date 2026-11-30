'use strict';
/* ══ LE DOMAINE GÉNÉRATIONS (étape 3) — RÉÉCRIT d'après pont.js generations* et produitPhotosVerrou ══
   La file elle-même (état en mémoire, battement, travail au poste) est dans ../generations.js. */
const { non } = require('../outils');
const D = require('../donnees');
const PE = require('../produits-ecriture');
const GN = require('../generations');

const msg = (e) => String((e && e.message) || e);
// pont.js _gen3dDroit : qui édite les fiches.
const droit3d = async (ctx) => (!(await ctx.session()) ? non('session')
  : (!(await ctx.droit('products:edit')) && !(await ctx.droit('inventory:edit')) && !(await ctx.droit('inventory:add'))) ? non('droit') : null);
const coquille3d = async (ctx) => !!(ctx.effets && ctx.effets.modele3dPresent && (await ctx.effets.modele3dPresent()));

module.exports = {
  /* L'état de la file pour les fenêtres : le rattrapage (au plus toutes les 5 min), l'historique gardé (200 au plus ; les
     actives et celles en attente jamais retirées), le battement relancé s'il y a du travail. */
  'generations:etat': async (ctx) => {
    if (!(await ctx.session())) return non('session');
    try { await GN.rattraper(ctx); } catch (e) {}
    const liste = GN.charger(ctx);
    const avant = liste.length;
    const finies = liste.filter((g) => !GN.active(g) && g.etat !== 'attente').sort((a, b) => (a.fin || a.debut || 0) - (b.fin || b.debut || 0));
    for (let i = 0; i < finies.length && liste.length > GN.HISTORIQUE; i++) liste.splice(liste.indexOf(finies[i]), 1);
    if (liste.length !== avant) GN.sauver(ctx);
    if (liste.some(GN.active)) GN.demarrer(ctx);
    const pub = liste.map((g) => GN.publique(ctx, g));
    const cours = pub.filter((x) => x.etat === 'cours');
    return Object.assign({ ok: true, liste: pub }, GN.G(ctx).quota ? { quota: true, motifStockage: 'quota' } : {}, { resume: pub.length ? { cours: cours.length, total: pub.length,
      attente: pub.filter((x) => x.etat === 'attente').length, echec: pub.filter((x) => x.etat === 'echec').length,
      coutCours: Math.round(cours.reduce((s2, x) => s2 + x.cout, 0) * 1000) / 1000 } : null });
  },
  /* LANCER un aperçu 3D : le verrou des photos d'abord (un autre poste refuse avant tout coût), puis The New Black ; la
     génération entre ensuite dans la file et continue sans la fenêtre. */
  'generations:lancer3d': async (ctx, saisie) => {
    const g0 = await droit3d(ctx); if (g0) return g0;
    const s = saisie || {};
    const produit = String(s.produit || '');
    const p = produit ? D.produit(ctx.magasin, produit) : null;
    if (!p) return non('produit_non_enregistre');
    if (!(await coquille3d(ctx))) return non('version_coquille');
    const liste = GN.charger(ctx);
    const deja = liste.find((x) => x.genre === '3d' && x.produit === produit && (GN.active(x) || x.etat === 'attente'));
    if (deja) return { ok: false, motif: 'deja_en_cours', par: deja.par, etape: deja.etapeCourante + 1, id: deja.id };
    if (liste.filter((x) => GN.active(x) && x.phase === 'tnb').length >= GN.MAX_TNB) return non('file_pleine');
    const par = await GN.parQui(ctx);
    const jeton = GN.jetonNeuf(ctx);
    const t = ctx.maintenant();
    const g = { id: GN.idNeuf(ctx, t), genre: '3d', produit,
      produitNom: p.name || produit, sku: p.sku || '', par, jeton, etat: 'cours', phase: 'lancer', debut: ctx.maintenant(), cout: 0,
      image: String(s.image || ''), dos: String(s.dos || ''), etapeCourante: 0,
      imageProduit: GN.imageProduit(p),
      etapes: GN.ETAPES.map((l) => ({ lib: l, etat: 'att', t0: 0, t1: 0 })) };
    const v = await GN.verrou(ctx, g);
    if (v && v.ok === false && v.tenu) return { ok: false, motif: 'deja_en_cours', par: v.tenu.par || '', etape: v.tenu.etape || '' };
    GN.etape(ctx, g, 0, 'cours');
    const r = await GN.tnb3dLancer(ctx, g.image, produit, !!s.forcer, g.dos, s.prix);
    if (!r || !r.ok) { await GN.rendreVerrou(ctx, g); return r || non('tnb_erreur'); }
    g.tnbId = r.id; g.cout = Number(r.cout) || 0; g.phase = 'tnb';
    GN.etape(ctx, g, 0, 'fait'); GN.etape(ctx, g, 1, 'cours');
    liste.push(g); GN.sauver(ctx);
    GN.demarrer(ctx);
    return { ok: true, id: g.id, cout: g.cout };
  },
  'generations:rattraper': async (ctx) => { if (!(await ctx.session())) return non('session'); await GN.rattraper(ctx, true); return { ok: true }; },
  /* AGIR : interrompre (une ou toutes), retirer une terminée, CONFIRMER ou REJETER un modèle en attente, marquer « vue ».
     Le coût déjà engagé chez The New Black ne revient pas. Rejeter retire le rendu déposé et le modèle. */
  'generations:agir': async (ctx, id, geste) => {
    const g0 = (geste === 'vu') ? ((await ctx.session()) ? null : non('session')) : await droit3d(ctx); if (g0) return g0;
    const liste = GN.charger(ctx);
    const cibles = (id === '*') ? liste.slice() : liste.filter((x) => x.id === String(id || ''));
    if (!cibles.length) return non('introuvable');
    let n = 0;
    for (const g of cibles) {
      if (geste === 'interrompre' && GN.active(g) && (g.genre === 'fantome' || g.genre === 'atelier' || g.genre === 'atelier3d')) {
        g._abandon = true;
        await GN.finir(ctx, g, 'interrompu', 'Arrêté — le rendu de The New Black sera ignoré' + (g.cout ? ' ; ' + g.cout.toFixed(2).replace('.', ',') + ' $ US déjà engagés.' : '.'));
        n++;
      } else if (geste === 'interrompre' && GN.active(g)) {
        g._abandon = true;
        await GN.finir(ctx, g, 'interrompu', 'Interrompue' + (g.cout ? ' — ' + g.cout.toFixed(2).replace('.', ',') + ' $ US déjà engagés chez The New Black.' : '.'));
        n++;
      } else if (geste === 'confirmer' && g.etat === 'attente') {
        g.etat = 'cours'; await GN.poser(ctx, g); n++;
      } else if (geste === 'rejeter' && g.etat === 'attente') {
        try { if (g.photoId) await GN.supprimerPhoto(ctx, g.photoId, true); } catch (e) {}
        try { if (g.modele) PE.effacerObjet(ctx, g.modele).catch(() => {}); } catch (e) {}
        g.etapes[GN.E_POSE].etat = 'err'; g.etapes[GN.E_POSE].t1 = ctx.maintenant();
        await GN.finir(ctx, g, 'rejete', 'Modèle rejeté — rien n’a été posé sur la fiche ; ' + (g.cout ? g.cout.toFixed(2).replace('.', ',') + ' $ US engagés.' : ''));
        n++;
      } else if (geste === 'retirer' && !GN.active(g) && g.etat !== 'attente') { liste.splice(liste.indexOf(g), 1); n++; }
      else if (geste === 'vu' && !g.vu && !GN.active(g) && g.etat !== 'attente') { g.vu = true; n++; }
    }
    GN.sauver(ctx);
    return { ok: true, n };
  },
  // La fenêtre Générations, ouverte par la coquille (sans détour).
  'generations:ouvrir': async (ctx) => {
    if (!(await ctx.session())) return non('session');
    if (!ctx.effets || !ctx.effets.dockOuvrir) return non('version_coquille');
    try {
      const r = await ctx.effets.dockOuvrir('generations');
      if (r === 'absent') return non('version_coquille');
      return (r === false || r === 'echec') ? non('echec') : { ok: true };
    } catch (e) { return non('echec'); }
  },
  /* « REFAIRE LA COULEUR » : retraiter un aperçu existant SANS NOUVEL APPEL PAYANT, depuis l'ORIGINAL allégé gardé 30 jours
     (gen_bruts, au serveur) — jamais depuis le modèle posé. `opts.verifier` : la question seule ; `opts.rattacher` : un
     original retrouvé à la main, rattaché d'abord. */
  'generations:refaireCouleur': async (ctx, cible, opts) => {
    const o = opts && typeof opts === 'object' ? opts : {};
    const g0 = await droit3d(ctx); if (g0) return g0;
    if (!(await coquille3d(ctx))) return non('version_coquille');
    const liste = GN.charger(ctx), id = String(cible || '');
    let src = liste.find((x) => x.id === id) || null;
    const produit = src ? src.produit : id;
    const p = produit ? D.produit(ctx.magasin, produit) : null;
    if (!p) return non('produit_non_enregistre');
    if (!src) src = liste.slice().reverse().find((x) => x.genre === '3d' && x.produit === produit && (x.etat === 'fini' || x.etat === 'attente')) || null;
    if (typeof o.rattacher === 'string' && /^data:model\/gltf-binary;base64,/.test(o.rattacher)) {
      try {
        const u = await PE.deposerSiDonnee(ctx, o.rattacher, 'brut3d');
        let w; try { w = await ctx.turso('gen_brut_poser', { produit, url: u, tnbId: '' }); } catch (e) { w = { ok: false, erreur: msg(e) || 'hors ligne' }; }
        if (!w || !w.ok) return non('rattachement_refuse');
      } catch (e) { return { ok: false, motif: 'rattachement_refuse', detail: msg(e) }; }
    }
    let lu; try { lu = await ctx.turso('gen_brut_lire', { produits: [produit] }); } catch (e) { lu = { ok: false, erreur: msg(e) || 'hors ligne' }; }
    let brutSrv = lu && lu.ok && lu.bruts ? lu.bruts[produit] || null : null;
    if (!(lu && lu.ok) && src && GN.brutVivant(ctx, src)) brutSrv = { url: src.glbBrut, creeLe: src.brutLe, expireLe: src.brutLe + GN.BRUT3D_JOURS * 86400000 };
    if (!brutSrv || !brutSrv.url) {
      const deja = liste.some((x) => x.genre === '3d' && x.produit === produit && x.brutLe);
      return { ok: false, motif: deja ? 'original_supprime' : 'original_absent', jours: GN.BRUT3D_JOURS };
    }
    if (o.verifier) return { ok: true, verifie: true, jours: GN.BRUT3D_JOURS, creeLe: brutSrv.creeLe, expireLe: brutSrv.expireLe };
    const pose = '', brut = brutSrv.url;
    if (liste.find((x) => x.genre === '3d' && x.produit === produit && (GN.active(x) || x.etat === 'attente'))) return non('deja_en_cours');
    const image = (src && src.image) || p.image || '', dos = (src && src.dos) || p.photoDos || '';
    if (!image || !dos) return non('photo_dos_absente');
    const par = await GN.parQui(ctx);
    const jeton = GN.jetonNeuf(ctx);
    const maintenant = ctx.maintenant();
    const g = { id: GN.idNeuf(ctx, maintenant), genre: '3d', produit, refaite: true,
      produitNom: p.name || produit, sku: p.sku || '', par, jeton, etat: 'cours', phase: 'local', debut: maintenant, cout: 0,
      image, dos, etapeCourante: 2, glbSource: brut, glbRepli: pose, glbBrut: brut, brutLe: brutSrv.creeLe,
      imageProduit: (src && src.imageProduit) || [p.image].filter((u) => typeof u === 'string' && /^https?:/.test(u))[0] || '',
      etapes: GN.ETAPES.map((l, i) => ({ lib: l, etat: i < 2 ? 'fait' : 'att', t0: i < 2 ? maintenant : 0, t1: i < 2 ? maintenant : 0 })) };
    const v = await GN.verrou(ctx, g);
    if (v && v.ok === false && v.tenu) return { ok: false, motif: 'deja_en_cours', par: v.tenu.par || '', etape: v.tenu.etape || '' };
    liste.push(g); GN.sauver(ctx);
    GN.demarrer(ctx);
    return { ok: true, id: g.id, source: 'original', expireLe: brutSrv.expireLe };
  },
};
