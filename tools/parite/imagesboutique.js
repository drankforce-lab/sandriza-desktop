'use strict';
/* Scénarios de parité — domaine Images de la boutique (étape 3, réécrit). */
const SESSION = { token: 'jeton-banc', staffId: 's1', id: 's1', firstName: 'Bobby', lastName: 'Banc', expiresAt: 9999999999999 };
const STAFF = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca' };
const { tissu: TISSU, bleu: BLEU, caramel: CARAMEL } = require('./images-banc.json');
const T = (op, json, status) => ({ fichier: 'turso-proxy.php', op, json, status });
const R2 = (url) => ({ fichier: 'r2-upload.php', json: url ? { ok: true, url } : { ok: false, error: 'quota' } });
const FAL = (json, status, extra) => Object.assign({ fichier: 'fal-proxy.php', json, status }, extra || {});
const SET = T('set_config', { ok: true });
const B = 'https://photos.sandriza.com/boutique/2026/';
const MANIF = { collection: '2026', images: { 'assets/img/hero/a.webp': B + 'a.webp', 'assets/img/hero/a-1400.webp': B + 'a.webp', 'assets/img/pages/ban-robes-printemps.webp': B + 'ban.webp',
  'assets/img/pages/ban-tout.webp': B + 'tout-hiver.webp', 'assets/img/pages/ban-jupes-hiver.webp': 'javascript:alert(1)' },
  saisons: { hiver: [{ video: B + 'v.mp4', poster: B + 'p.webp', cx: 0.4 }] }, precedente: { collection: '2025', images: { 'assets/img/x.webp': B + 'x.webp' } }, maj: '2026-11-01T00:00:00.000Z' };
const COLL = (etat, extra) => Object.assign({ annee: '2027', etat, phase: etat, depense: 1.2, erreur: '', taches: [
  { id: 'h1', titre: 'Héro 1', groupe: 'accueil', chemins: ['assets/img/hero/a.webp', 'assets/img/hero/a-1400.webp'], saison: '', plan: 1, format: '16:9', etat: 'faite', url: B + 'n-a.webp', erreur: '', video: null },
  { id: 'h2', titre: 'Héro 2', chemins: ['assets/img/hero/b.webp'], saison: '', plan: 1, format: '16:9', etat: 'echec', url: '', erreur: 'refus', video: null },
  { id: 'p1', titre: 'Printemps 1', chemins: [], saison: 'printemps', plan: 2, cx: 0.3, format: '16:9', etat: 'faite', url: B + 'pr1.webp', erreur: '', video: { etat: 'prete', url: B + 'pr1.mp4', erreur: '' } },
  { id: 'p2', titre: 'Printemps 2', chemins: [], saison: 'printemps', plan: 1, cx: 0.5, format: '16:9', etat: 'faite', url: B + 'pr2.webp', erreur: '', depuis: 7, reprise: true, video: { etat: 'prete', url: B + 'pr2.mp4', erreur: '' } },
  { id: 'e1', titre: 'Été 1', chemins: [], saison: 'ete', plan: 1, format: '16:9', etat: 'faite', url: B + 'e1.webp', erreur: '', video: { etat: 'echec', url: '', erreur: 'délai' } }] }, extra || {});
// Une collection à lancer : une image d'accueil (gardée de l'aperçu), un plan de saison (généré), sa bannière reprise (dérivée).
const TACHES = [
  { id: 'h1', titre: 'Héro', groupe: 'accueil', chemins: ['assets/img/hero/a.webp', 'assets/img/hero/a-1400.webp'], format: '16:9', consigne: 'Une femme élégante dans une rue d’hiver au crépuscule' },
  { id: 'p1', titre: 'Printemps 1', saison: 'printemps', plan: 9, cx: 2, format: '21:9', consigne: 'Une femme élégante dans un jardin fleuri au printemps', consigneVideo: 'Lente avancée de caméra' },
  { id: 'r1', titre: 'Bannière robes', chemins: ['assets/img/pages/ban-robes-printemps.webp'], depuis: 'p1', miroir: 1, consigne: 'Une bannière reprise du plan du printemps (sa consigne)' },
  { id: 'r2', titre: 'Reprise orpheline', chemins: ['assets/img/pages/ban-x.webp'], depuis: 'h1', consigne: 'Une reprise qui ne vise pas un plan de saison : générée' }];
const S = (op, nom, args, extra) => Object.assign({ nom, op, args, session: SESSION, staff: STAFF, base: { elg_images_cfg: MANIF }, serveur: [] }, extra || {});
const H = 1767225600000;   // 2026-01-01

module.exports = [
  // ── le manifeste ──
  S('imagesboutique:donnees', 'sans session', [], { session: null, staff: null }),
  S('imagesboutique:donnees', 'lecture seule', [], { droits: ['config-appearance'] }),
  S('imagesboutique:donnees', 'aucun manifeste', [], { base: {} }),
  S('imagesboutique:donnees', 'manifeste illisible', [], { base: { elg_images_cfg: '{mauvais' } }),
  S('imagesboutique:remplacer', 'lecture seule : refusé', ['assets/img/hero/a.webp', TISSU], { droits: ['config-appearance'] }),
  S('imagesboutique:remplacer', 'chemin hors des images', ['index.html', TISSU]),
  S('imagesboutique:remplacer', 'chemin qui remonte', ['assets/img/../x.webp', TISSU]),
  S('imagesboutique:remplacer', 'format refusé', ['assets/img/hero/a.webp', 'data:image/gif;base64,R0lG']),
  S('imagesboutique:remplacer', 'remplacée (3 tailles, une autre invalide)', ['assets/img/pages/ban-robes.webp', BLEU, ['assets/img/pages/ban-robes-1400.webp', '../x', 'assets/img/pages/ban-robes-800.webp']],
    { serveur: [R2(B + 'neuve.webp'), SET], horloge: H, observer: ['elg_images_cfg'] }),
  S('imagesboutique:remplacer', 'sans manifeste : la collection 2026', ['assets/video/saisons/ete-1.mp4', CARAMEL], { base: {}, serveur: [R2(B + 'v.webp'), SET], horloge: H, observer: ['elg_images_cfg'] }),
  S('imagesboutique:remplacer', 'dépôt refusé', ['assets/img/hero/a.webp', TISSU], { serveur: [R2(null)], observer: ['elg_images_cfg'] }),
  S('imagesboutique:remplacer', 'le nuage refuse', ['assets/img/hero/a.webp', TISSU], { serveur: [R2(B + 'n.webp'), T('set_config', { error: 'droit_insuffisant' }, 403)], horloge: H, observer: ['elg_images_cfg'] }),
  S('imagesboutique:retablir', 'rétablie avec ses tailles', ['assets/img/hero/a.webp', ['assets/img/hero/a-1400.webp', 'assets/img/hero/inconnue.webp']], { serveur: [SET], horloge: H, observer: ['elg_images_cfg'] }),
  S('imagesboutique:retablir', 'rien à rétablir : rien n’est écrit', ['assets/img/hero/zzz.webp'], { observer: ['elg_images_cfg'] }),
  S('imagesboutique:retablir', 'chemin invalide', ['x.webp']),
  S('imagesboutique:retablir', 'sans droit', ['assets/img/hero/a.webp'], { droits: [] }),
  S('imagesboutique:revenir', 'à la collection précédente', [], { serveur: [SET], horloge: H, observer: ['elg_images_cfg'] }),
  S('imagesboutique:revenir', 'aucune précédente', [], { base: { elg_images_cfg: { collection: '2026', images: {} } } }),
  S('imagesboutique:revenir', 'lecture seule : refusé', [], { droits: ['config-appearance'] }),

  // ── l'aperçu ──
  S('imagesboutique:apercu', 'consigne trop courte', ['  une robe  ']),
  S('imagesboutique:apercu', 'image rendue (format inconnu → 16:9)', ['Une femme élégante dans une rue d’automne,   portant un manteau long', '2:1'],
    { serveur: [FAL({ ok: true, dataUrl: TISSU, cout: 0.06 })] }),
  S('imagesboutique:apercu', 'portrait, sans coût indiqué', ['Une femme élégante dans une rue d’automne, portant un manteau', '3:4'], { serveur: [FAL({ ok: true, images: [BLEU] })] }),
  S('imagesboutique:apercu', 'aucune image', ['Une femme élégante dans une rue d’automne, portant un manteau'], { serveur: [FAL({ ok: true })] }),
  S('imagesboutique:apercu', 'plafond', ['Une femme élégante dans une rue d’automne, portant un manteau'], { serveur: [FAL({ ok: false, motif: 'plafond', error: 'Plafond atteint' }, 402)] }),
  S('imagesboutique:apercu', 'illisible', ['Une femme élégante dans une rue d’automne, portant un manteau'], { serveur: [FAL(null, 502, { brut: '<html>' })] }),
  S('imagesboutique:apercu', 'sans droit', ['Une femme élégante dans une rue d’automne, portant un manteau'], { droits: [] }),

  // ── la collection (l'état) ──
  S('imagesboutique:collection', 'aucune', []),
  S('imagesboutique:collection', 'en revue', [], { base: { elg_img_collection: COLL('revue') } }),
  S('imagesboutique:collection', 'illisible', [], { base: { elg_img_collection: { taches: 'non' } } }),
  S('imagesboutique:collection', 'lecture seule : refusé', [], { droits: ['config-appearance'] }),
  S('imagesboutique:ecrire', 'pas en revue', [], { base: { elg_images_cfg: MANIF, elg_img_collection: COLL('images') } }),
  S('imagesboutique:ecrire', 'écrite : images faites, saisons à 2 vidéos, précédente gardée', [],
    { base: { elg_images_cfg: MANIF, elg_img_collection: COLL('revue') }, serveur: [SET], horloge: H, observer: ['elg_images_cfg', 'elg_img_collection'] }),
  S('imagesboutique:ecrire', 'prête, le nuage refuse', [], { base: { elg_images_cfg: MANIF, elg_img_collection: COLL('prete') }, serveur: [T('set_config', { error: 'panne' }, 500)], horloge: H, observer: ['elg_images_cfg', 'elg_img_collection'] }),
  S('imagesboutique:oublier', 'en cours : refusé', [], { base: { elg_img_collection: COLL('videos') }, observer: ['elg_img_collection'] }),
  S('imagesboutique:oublier', 'oubliée', [], { base: { elg_img_collection: COLL('pause') }, observer: ['elg_img_collection'] }),
  S('imagesboutique:oublier', 'rien à oublier', [], { base: {}, observer: ['elg_img_collection'] }),

  // ── les bannières ──
  S('imagesboutique:bannieres', 'en hiver (catégories du poste)', [], { horloge: H,
    base: { elg_images_cfg: MANIF, elg_inv_cats: [{ catKey: 'robes', name: 'Robes' }, { catKey: 'Lingerie fine!', name: 'Lingerie', nameEN: 'Lingerie EN' }, { catKey: 'bijoux', name: 'Bijoux' }, { name: 'sans clé' }] } }),
  S('imagesboutique:bannieres', 'au printemps, catégories par défaut, lecture seule', [], { horloge: Date.UTC(2026, 3, 15, 12), base: { elg_images_cfg: MANIF }, droits: ['config-appearance'] }),
  S('imagesboutique:bannieres', 'à la limite d’une saison (une semaine d’avance)', [], { horloge: Date.UTC(2026, 5, 15, 12), base: {} }),
  S('imagesboutique:bannieres', 'automne', [], { horloge: Date.UTC(2026, 8, 20, 12), base: {} }),
  S('imagesboutique:banniere', 'saison inconnue', ['robes', 'mousson']),
  S('imagesboutique:banniere', 'clé vide', ['!!', 'ete']),
  S('imagesboutique:banniere', 'générée (catégorie connue)', ['Robes', 'ete', '', 0.06], { serveur: [FAL({ ok: true, dataUrl: CARAMEL, cout: 0.06 }), R2(B + 'ban-robes-ete.webp'), SET], horloge: H, observer: ['elg_images_cfg'] }),
  S('imagesboutique:banniere', 'nouvelle catégorie (nom dans la consigne), prix par défaut', ['lingerie', 'hiver', 'Lingerie <fine> "soie"'], { base: {}, serveur: [FAL({ ok: true, image: TISSU }), R2(B + 'ban-l.webp'), SET], horloge: H, observer: ['elg_images_cfg'] }),
  S('imagesboutique:banniere', 'prix changé', ['tout', 'automne', '', 0.05], { serveur: [FAL({ ok: false, motif: 'prix_change', error: 'prix' }, 409)] }),
  S('imagesboutique:banniere', 'relais illisible', ['tout', 'automne'], { serveur: [FAL(null, 500, { brut: 'x' })] }),
  S('imagesboutique:banniere', 'dépôt refusé', ['tout', 'printemps'], { serveur: [FAL({ ok: true, dataUrl: BLEU }), R2(null)], observer: ['elg_images_cfg'] }),
  S('imagesboutique:banniere', 'lecture seule : refusé', ['tout', 'printemps'], { droits: ['config-appearance'] }),

  // ── le TRAVAIL de la collection (chaque scénario finit hors de « images » et « vidéos » : la minuterie s'arrête) ──
  S('imagesboutique:lancer', 'lecture seule : refusé', ['2027', []], { droits: ['config-appearance'] }),
  S('imagesboutique:lancer', 'déjà en cours', ['2027', [{ id: 'x', chemins: ['assets/img/x.webp'], consigne: 'C'.repeat(30) }]], { base: { elg_img_collection: COLL('videos') } }),
  S('imagesboutique:lancer', 'année invalide', ['1999', [{ id: 'x', chemins: ['assets/img/x.webp'], consigne: 'C'.repeat(30) }]]),
  S('imagesboutique:lancer', 'consigne trop courte', ['2027', [{ id: 'x', chemins: ['assets/img/x.webp'], consigne: 'court' }]]),
  S('imagesboutique:lancer', 'rien de valable', ['2027', [{ id: '', chemins: ['assets/img/x.webp'] }, { id: 'y', chemins: ['../x'] }, null]]),
  S('imagesboutique:lancer', 'prix changé (les gardées et les reprises ne coûtent rien)', ['2027', TACHES, { h1: TISSU }, 0.5]),
  S('imagesboutique:lancer', 'lancée : une gardée déposée, deux générées (une reprise orpheline), une reprise dérivée, puis en revue', ['2027', TACHES, { h1: TISSU, inconnue: BLEU }, 0.12],
    { base: {}, horloge: H, attente: 3000, serveur: [FAL({ ok: true, dataUrl: CARAMEL }), R2(B + 'depot.webp')], observer: ['elg_img_collection'] }),
  S('imagesboutique:pause', 'rien à mettre en pause', [], { base: {} }),
  S('imagesboutique:pause', 'en pause', [], { base: { elg_img_collection: COLL('images', { taches: COLL('revue').taches.map((t) => Object.assign({}, t, { etat: t.etat === 'faite' ? 'faite' : 'attente' })) }) }, horloge: H, observer: ['elg_img_collection'] }),
  S('imagesboutique:pause', 'reprise : la génération repart et finit en revue', [], { base: { elg_img_collection: COLL('pause', { pauseDe: 'images', erreur: 'plafond' }) }, horloge: H, attente: 3000,
    serveur: [FAL({ ok: true, image: BLEU }), R2(B + 'h2.webp')], observer: ['elg_img_collection'] }),
  S('imagesboutique:refaire', 'introuvable', ['zz'], { base: { elg_img_collection: COLL('revue') } }),
  S('imagesboutique:refaire', 'pendant les vidéos : refusé', ['h1'], { base: { elg_img_collection: COLL('videos') } }),
  S('imagesboutique:refaire', 'refaite avec une consigne ajustée ; le relais refuse deux fois → échec', ['h2', '  Une nouvelle   consigne bien plus précise pour cette image  '],
    { base: { elg_img_collection: COLL('revue') }, horloge: H, attente: 3000, serveur: [FAL({ ok: false, motif: 'contenu', error: 'refusé par le filtre' }, 422)], observer: ['elg_img_collection'] }),
  S('imagesboutique:refaire', 'plafond : la collection se met en pause', ['h1'], { base: { elg_img_collection: COLL('revue') }, horloge: H, attente: 1500,
    serveur: [FAL({ ok: false, motif: 'plafond', error: 'Plafond atteint' }, 402)], observer: ['elg_img_collection'] }),
  S('imagesboutique:animer', 'pas en revue', [0.42], { base: { elg_img_collection: COLL('images') } }),
  S('imagesboutique:animer', 'prix changé', [0.99], { base: { elg_img_collection: COLL('revue') } }),
  S('imagesboutique:animer', 'les vidéos : soumise, sondée, rapatriée, puis prête', [0.42], { base: { elg_img_collection: COLL('revue', { taches: COLL('revue').taches.map((t) => (t.id === 'p1' ? Object.assign({}, t, { video: { etat: 'attente', url: '', erreur: '' } }) : t)) }) },
    horloge: H, attente: 13500, observer: ['elg_img_collection'],
    serveur: [FAL({ ok: true, etat: 'COMPLETED' }, 200, { si: { file: 'etat' } }), FAL({ ok: true, url: B + 'pr1-nouvelle.mp4' }, 200, { si: { file: 'video' } }),
      FAL({ ok: true, etat_url: 'https://queue.fal.run/e1', resultat_url: 'https://queue.fal.run/r1' })] }),
];
