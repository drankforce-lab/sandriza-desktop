'use strict';
/* ══ LA FIN DE L'ÉTAPE 3 — RÉÉCRITE d'après pont.js et photos.js ══
   Le suivi des dépenses d'images (fal.ai, The New Black) et son plafond, le compte Photoroom, l'explorateur et le PANIER
   qu'il partage avec le Studio, le MOTEUR DE LOTS (une file de traitements payants, une photo à la fois, arrêtée par le
   plafond), et la migration des images base64 → R2 (images.js, repris tel quel : images-migration.js). */
const { non } = require('../outils');
const D = require('../donnees');
const PE = require('../produits-ecriture');
const PH = require('../photos-donnees');
const ECR = require('../ecritures');

const msg = (e) => String((e && e.message) || e);
const cfgApparence = (ctx) => ctx.droit('config-appearance');
const dock = async (ctx, vue) => {
  if (!ctx.effets || !ctx.effets.dockOuvrir) return non('version_coquille');
  try {
    const r = await ctx.effets.dockOuvrir(vue);
    if (r === 'absent') return non('version_coquille');
    return (r === false || r === 'echec') ? non('echec') : { ok: true };
  } catch (e) { return non('echec'); }
};

// ── le moteur de lots (photos.js _LOTS, _lotsMoteur…) : en mémoire, réécrit à chaque changement ──
const CLE_LOTS = 'elg_photo_lots';
// Au chargement : un lot « en cours » devient « en pause », jamais reparti tout seul (un traitement payant).
function lots(ctx) {
  const st = ctx.etat.lots || (ctx.etat.lots = { liste: null, actif: false, panier: { ids: [], quand: 0 } });
  if (!st.liste) {
    let l = [];
    try { l = JSON.parse(ctx.magasin.get(CLE_LOTS) || '[]'); if (!Array.isArray(l)) l = []; } catch (e) { l = []; }
    st.liste = l.map((x) => (x.etat === 'encours' ? Object.assign({}, x, { etat: 'pause', courant: null }) : x));
    ecrireLots(ctx, st);
  }
  return st;
}
const ecrireLots = (ctx, st) => { try { ECR.ecrireCle(ctx, CLE_LOTS, JSON.stringify(st.liste)); } catch (e) {} };
const lotPublic = (l) => ({
  id: l.id, nom: l.nom || '', quoi: l.quoi, quoiLibelle: (PH.TRAITEMENTS[l.quoi] || {}).libelle || l.quoi,
  etat: l.etat, priorite: l.priorite || 0,
  total: l.total || 0, faits: (l.faits || []).length, echecs: (l.echecs || []).length,
  restants: (l.restants || []).length,
  courant: l.courant || null, creeLe: l.creeLe || '', finLe: l.finLe || '',
  motifPause: (l.etat === 'pause' && l.motifPause) ? l.motifPause : '',
  detailEchecs: (l.echecs || []).slice(0, 20),
});
// Le prochain lot : priorité d'abord, puis le plus ancien ; UN seul à la fois.
const lotSuivant = (st) => {
  const prets = st.liste.filter((l) => (l.etat === 'file' || l.etat === 'encours') && (l.restants || []).length);
  if (!prets.length) return null;
  prets.sort((a, b) => (b.priorite || 0) - (a.priorite || 0) || String(a.creeLe).localeCompare(String(b.creeLe)));
  return prets[0];
};
const trouver = (ctx, id) => PH.lireAvecMemoire(ctx).items.find((x) => x.id === id) || null;
async function lotsMoteur(ctx) {
  const st = lots(ctx);
  if (st.actif) return;
  st.actif = true;
  const { traiterUn } = require('./photos').interne;
  try {
    for (;;) {
      const l = lotSuivant(st);
      if (!l) break;
      l.etat = 'encours';
      if (!l.debutLe) l.debutLe = new Date(ctx.maintenant()).toISOString();
      const id = l.restants[0];
      const it = trouver(ctx, id);
      l.courant = it ? { id, code: it.code, nom: it.name || it.code } : { id, code: id, nom: id };
      ecrireLots(ctx, st);
      let r = null;
      try { r = await traiterUn(ctx, id, l.quoi, l.options || {}); }
      catch (e) { r = { ok: false, detail: msg(e) }; }
      // le lot relu APRÈS l'attente : pause, arrêt ou priorité ont pu changer pendant l'appel
      const vif = st.liste.find((x) => x.id === l.id);
      if (!vif) continue;
      // le PLAFOND arrête toute la file ; la photo retourne dans les restants (ni traitée ni facturée)
      if (r && r.motif === 'plafond') {
        vif.courant = null;
        if (vif.etat === 'encours' || vif.etat === 'file') { vif.etat = 'pause'; vif.motifPause = String((r && r.detail) || 'Plafond mensuel de dépense atteint.'); }
        ecrireLots(ctx, st);
        break;
      }
      vif.restants = (vif.restants || []).filter((x) => x !== id);
      if (r && r.ok) vif.faits = (vif.faits || []).concat([id]);
      else vif.echecs = (vif.echecs || []).concat([{ id, nom: (it && (it.name || it.code)) || id, detail: String((r && (r.detail || r.motif)) || 'échec') }]);
      vif.courant = null;
      if (!vif.restants.length && vif.etat !== 'arrete') { vif.etat = 'fini'; vif.finLe = new Date(ctx.maintenant()).toISOString(); }
      ecrireLots(ctx, st);
      await new Promise((res) => setTimeout(res, 0));
    }
  } finally { st.actif = false; }
}

// La migration base64 → R2 (images.js du site, ses dépendances fournies par le moteur).
async function migration(ctx) {
  const peut = { 'products:edit': !!(await ctx.droit('products:edit')) };
  return require('../images-migration')({
    Staff: { can: (p) => !!peut[p], addLog: (type, txt) => { if (ctx.effets && ctx.effets.journalPersonnel) ctx.effets.journalPersonnel(type, txt); } },
    DB: { getProducts: () => D.produits(ctx.magasin), updateProduct: (id, patch) => PE.produitMaj(ctx, id, patch) },
    TursoDB: { uploadObjectIfDataUrl: (v, dossier) => PE.deposerSiDonnee(ctx, v, dossier), fetchObjectDataUrl: (u) => PE.relireObjet(ctx, u) },
  });
}

module.exports = {
  /* Le suivi des dépenses d'images : le résumé ou le journal (fal-proxy), l'onglet The New Black (tnb-proxy) ; le VŒU du
     tableau de bord (ouvrir sur un onglet) rendu une fois. Droit « config » : c'est un écran de coût. */
  'fal:suivi': async (ctx, quoi) => {
    if (!(await ctx.session())) return non('session');
    if (!(await cfgApparence(ctx))) return non('droit');
    const voeu = (ctx.effets && ctx.effets.voeuFal) ? String((await ctx.effets.voeuFal()) || '') : '';
    if (String(quoi || '') === 'tnb') {
      try {
        const r = await ctx.post('tnb-proxy.php?action=suivi', { action: 'suivi' });
        const j = r.illisible ? null : r.json;
        if (!r.httpOk || !j || !j.ok) return { ok: false, motif: 'echec', detail: (j && j.error) || ('HTTP ' + r.status) };
        return Object.assign(j, voeu ? { voeu } : {});
      } catch (e) { return { ok: false, motif: 'echec', detail: msg(e) }; }
    }
    const q = (String(quoi || '') === 'journal') ? 'journal' : 'resume';
    try {
      const r = await ctx.post('fal-proxy.php?action=' + q, { action: q });
      const j = r.illisible ? null : r.json;
      if (!r.httpOk || !j || !j.ok) return { ok: false, motif: 'echec', detail: (j && j.error) || ('HTTP ' + r.status) };
      return Object.assign(j, voeu ? { voeu } : {});
    } catch (e) { return { ok: false, motif: 'echec', detail: msg(e) }; }
  },
  'fal:ouvrir': async (ctx) => {
    if (!(await ctx.session())) return non('session');
    if (!(await cfgApparence(ctx))) return non('droit');
    return dock(ctx, 'fal-suivi');
  },
  /* Le plafond mensuel de dépense : un réglage d'ARGENT (paiements ou système, en écriture) ; borné de 0 à 1 000 000 $,
     au cent ; écrit au serveur (clé protégée). */
  'fal:plafondPoser': async (ctx, saisie) => {
    if (!(await ctx.session())) return non('session');
    if (!(await cfgApparence(ctx))) return non('droit');
    if (!(await ctx.droit('config-payments:edit')) && !(await ctx.droit('config-system:edit'))) return non('droit');
    const s = saisie || {};
    const mensuel = Math.min(1000000, Math.max(0, Math.round((parseFloat(s.mensuel) || 0) * 100) / 100));
    const valeur = { actif: !!s.actif, mensuel };
    try { await ECR.fiable(ctx, 'set_config', { key: 'img_plafond', value: JSON.stringify(valeur) }, 'configuration : img_plafond'); }
    catch (e) { return { ok: false, motif: 'nuage', detail: msg(e) }; }
    return { ok: true, plafond: valeur };
  },
  // Les compteurs Photoroom, lus en direct du relais.
  'photoroom:compte': async (ctx) => {
    if (!(await ctx.session())) return non('session');
    if (!(await cfgApparence(ctx))) return non('droit');
    try {
      const r = await ctx.post('photoroom-proxy.php', { action: 'compte' });
      const j = r.illisible ? null : r.json;
      if (!r.httpOk || !j || !j.ok) return { ok: false, motif: 'echec', detail: (j && j.error) || ('HTTP ' + r.status) };
      return j;
    } catch (e) { return { ok: false, motif: 'echec', detail: msg(e) }; }
  },
  // L'explorateur dans sa propre fenêtre (jamais par le dock : il prendrait la place du Studio).
  'explorateur:ouvrir': async (ctx) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('photos'))) return non('droit');
    if (!ctx.effets || !ctx.effets.ouvrirExplorateur) return non('version_coquille');
    try {
      const r = await ctx.effets.ouvrirExplorateur();
      if (r === 'absent') return non('version_coquille');
      return (r === false || r === 'echec') ? non('echec') : { ok: true };
    } catch (e) { return non('echec'); }
  },
  // ── le panier partagé : l'explorateur choisit, le Studio décide (un plan de travail de séance, jamais en base) ──
  'panier:poser': async (ctx, ids) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('photos'))) return non('droit');
    if (!(await ctx.droit('photos:edit'))) return { ok: false, motif: 'droit' };
    const l = (Array.isArray(ids) ? ids : []).map(String).filter(Boolean);
    lots(ctx).panier = { ids: l, quand: ctx.maintenant() };
    return { ok: true, combien: l.length };
  },
  'panier:lire': async (ctx) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('photos'))) return non('droit');
    const st = lots(ctx), ix = PH.indexFiches(D.produits(ctx.magasin));
    const vivantes = st.panier.ids.map((id) => trouver(ctx, id)).filter(Boolean);
    return { ok: true, quand: st.panier.quand, photos: vivantes.map((it) => PH.ligne(it, ix)) };
  },
  'panier:vider': async (ctx) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('photos'))) return non('droit');
    lots(ctx).panier = { ids: [], quand: 0 };
    return { ok: true };
  },
  // ── les lots : l'état (sondé par toutes les fenêtres : léger), créer, agir ──
  'lots:etat': async (ctx) => {
    if (!(await ctx.session())) return non('session');
    try {
      const st = lots(ctx);
      const l = st.liste.map(lotPublic);
      const encours = l.filter((x) => x.etat === 'encours'), enFile = l.filter((x) => x.etat === 'file');
      return { ok: true, peutModifier: !!(await ctx.droit('photos:edit')), lots: l, actif: encours.length > 0 || enFile.length > 0,
        resume: encours.length ? { id: encours[0].id, nom: encours[0].nom, fait: encours[0].faits + encours[0].echecs, total: encours[0].total, enFile: enFile.length } : null };
    } catch (e) { return { ok: true, lots: [], actif: false, resume: null }; }
  },
  /* Créer un lot : ce qui est DÉJÀ fait est écarté (et dit), sauf « refaire » ; le lot part en fond, sans attendre. */
  'lots:creer': async (ctx, saisie) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('photos:edit'))) return non('droit');
    try {
      const s = saisie || {};
      const quoi = String(s.quoi || '');
      if (!PH.TRAITEMENTS[quoi]) return { ok: false, motif: 'traitement_inconnu' };
      const ids = (Array.isArray(s.ids) ? s.ids : []).map(String).filter(Boolean);
      if (!ids.length) return { ok: false, motif: 'aucune_photo' };
      const refaire = !!s.refaire;
      const retenus = [], deja = [];
      ids.forEach((id) => {
        const it = trouver(ctx, id);
        if (!it) return;
        if (!refaire && (it.faits || []).indexOf(quoi) >= 0) deja.push(id); else retenus.push(id);
      });
      if (!retenus.length) return { ok: false, motif: 'toutes_deja_faites', deja: deja.length };
      const st = lots(ctx), t = ctx.maintenant();
      const lot = {
        id: 'lot_' + t.toString(36) + Math.floor(ctx.aleatoire() * 1000).toString(36),
        nom: String(s.nom || '').trim() || ((PH.TRAITEMENTS[quoi].libelle) + ' — ' + retenus.length + ' photos'),
        quoi, options: s.options || {}, priorite: (s.priorite === 1 || s.priorite === '1') ? 1 : 0,
        etat: 'file', restants: retenus.slice(), faits: [], echecs: [],
        total: retenus.length, creeLe: new Date(t).toISOString(), debutLe: '', finLe: '', courant: null,
      };
      st.liste.push(lot);
      ecrireLots(ctx, st);
      lotsMoteur(ctx);
      return { ok: true, id: lot.id, nom: lot.nom, total: lot.total, ignorees: deja.length };
    } catch (e) { return { ok: false, motif: 'echec', detail: msg(e) }; }
  },
  /* Pause, reprendre, arrêter (ne détruit rien), priorité, retirer (pas en cours). */
  'lots:agir': async (ctx, id, geste, valeur) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('photos:edit'))) return non('droit');
    try {
      const st = lots(ctx);
      const l = st.liste.find((x) => x.id === String(id || ''));
      if (!l) return { ok: false, motif: 'introuvable' };
      switch (String(geste || '')) {
        case 'pause':
          if (l.etat !== 'encours' && l.etat !== 'file') return { ok: false, motif: 'pas_en_cours' };
          l.etat = 'pause'; break;
        case 'reprendre':
          if (l.etat !== 'pause' && l.etat !== 'arrete') return { ok: false, motif: 'pas_en_pause' };
          if (!(l.restants || []).length) return { ok: false, motif: 'rien_a_reprendre' };
          l.etat = 'file'; l.motifPause = ''; break;
        case 'arreter': l.etat = 'arrete'; break;
        case 'priorite': l.priorite = (valeur === 1 || valeur === '1' || valeur === true) ? 1 : 0; break;
        case 'retirer':
          if (l.etat === 'encours') return { ok: false, motif: 'en_cours' };
          st.liste = st.liste.filter((x) => x.id !== l.id); break;
        default: return { ok: false, motif: 'geste_inconnu' };
      }
      ecrireLots(ctx, st);
      lotsMoteur(ctx);
      return { ok: true, etat: l.etat, nom: l.nom };
    } catch (e) { return { ok: false, motif: 'echec', detail: msg(e) }; }
  },
  // ── la migration des images base64 → R2 (droit products:edit, même pour l'état : il montre le catalogue) ──
  'images:etat': async (ctx) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('products:edit'))) return non('droit');
    try { return (await (await migration(ctx))._imagesEtatCoeur()) || { ok: true }; } catch (e) { return { ok: false, motif: 'echec', detail: msg(e) }; }
  },
  'images:migrer': async (ctx, o) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('products:edit'))) return non('droit');
    try { return (await (await migration(ctx))._imagesMigrerCoeur(o)) || { ok: true }; } catch (e) { return { ok: false, motif: 'echec', detail: msg(e) }; }
  },
};
