'use strict';
/* Scénarios de parité — domaine Générations (étape 3, réécrit). L'ordre compte : la file vit EN MÉMOIRE (comme _gens de la
   page, chargée une fois au chargement de la page — donc VIDE au banc), et le battement (2,5 s) tourne pendant l'attente
   d'un scénario. Chaque scénario finit SANS génération active (sinon le battement d'un côté déborderait sur le suivant).
   ⚠ Le premier scénario attend 21 s sans coquille 3D : la page lance son rattrapage 20 s après son chargement. */
const SESSION = { token: 'jeton-banc', staffId: 's1', id: 's1', firstName: 'Bobby', lastName: 'Banc', expiresAt: 9999999999999 };
const STAFF = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca' };
const { tissu: TISSU, caramel: CARAMEL, kaki: KAKI, bleu: BLEU } = require('./images-banc.json');
const U = (n) => 'https://photos.sandriza.com/products/2026/' + n + '.webp';
const T = (op, json, status, extra) => Object.assign({ fichier: 'turso-proxy.php', op, json, status }, extra || {});
const TNB = (action, json, status, extra) => Object.assign({ fichier: 'tnb-proxy.php', action, json, status }, extra || {});
const R2F = (url, img) => ({ fichier: 'r2-upload.php', action: 'fetch', si: { url }, json: img ? { ok: true, dataUrl: img } : { ok: false, error: 'objet introuvable' } });
const R2UP = { fichier: 'r2-upload.php', json: { ok: true, url: 'https://photos.sandriza.com/divers/2026/depot.bin' } };
const GLB = 'data:model/gltf-binary;base64,Z2xURgIAAAA=';
const PRODUITS = [
  { id: 'p1', name: 'Chemise Walla', sku: 'HAU-000001', image: U('p1'), photoDos: U('p1-dos'), modele3d: 'https://photos.sandriza.com/products/2026/ancien.glb' },
  { id: 'p2', name: 'Robe', sku: 'ROB-000002', image: U('p2'), additionalImages: { derriere: U('p2-dos') } },
  { id: 'p3', name: 'Sans dos', sku: 'X-3', image: U('p3') },
];
const BASE = { elg_products: PRODUITS, elg_staff_users: [{ id: 's1', username: 'bobby', email: 'bobby@exemple.ca' }] };
// La coquille 3D : chaque étape répond tout de suite (le calcul lourd n'est pas l'objet du banc).
const M3D = (controle, extra) => Object.assign({
  telecharger: { ok: true }, recaler: { ok: true, recalage: { dx: 1 }, brut: GLB }, projeter: { ok: true },
  aplanir: { ok: true, avant: { moyenne: 10 }, apres: { moyenne: 2 } },
  couleur: { ok: true, ecartAvant: 8, ecartApres: 2, rendu: { uniformite: 2.1, ecartPhoto: 1.5, iterations: 3, premier: { uniformite: 5 } } },
  compresser: { ok: true, octets: 204800 },
  controler: Object.assign({ ok: true, glb: GLB, vignette: TISSU, octets: 204800, apres: { devant: { iou: 0.95 }, dos: { iou: 0.92, motif: 0.4, ecartCouleur: 2 } },
    avant: { dos: { motif: 0.2 } }, structure: { devant: { contours: 0.3 }, dos: { contours: 0.28 } } }, controle || {}),
}, extra || {});
const PHOTOS = [R2F(U('p1'), CARAMEL), R2F(U('p1-dos'), KAKI), R2F(U('p2'), BLEU), R2F(U('p2-dos'), TISSU)];
const SERVEUR_OK = PHOTOS.concat([T('gen_verrou_prendre', { ok: true }), T('gen_verrou_rendre', { ok: true }), T('gen_brut_poser', { ok: true }),
  T('config_list_upsert', { ok: true }), T('upsert', { ok: true }), T('product_history', { ok: true }), T('gen_verrou_liste', { ok: true, verrous: {} }),
  T('config_list_remove', { ok: true }), TNB('payes3d', { ok: true, payes: [] }), R2UP]);
let h = 1767268800000;
const HT = () => (h += 3600000);
// La photothèque du site garde en MÉMOIRE son compteur de codes (photos.js _seq) d'un scénario à l'autre : on la fait relire
// (comme à chaque visite de son écran), à un instant futur propre au scénario (son index des fiches est gardé 1,5 s).
const AVANT = "{ const h0 = window.__HORLOGE; window.__gIdx = (window.__gIdx || 0) + 1; window.__HORLOGE = 9.5e15 + window.__gIdx * 1e6; "
  + "try { if (typeof Photos !== 'undefined' && Photos._photosDonnees) Photos._photosDonnees({}); } finally { window.__HORLOGE = h0; } }";
const S = (op, nom, args, extra) => Object.assign({ nom, op, args, session: SESSION, staff: STAFF, base: BASE, serveur: [], avant: AVANT }, extra || {});
// Un lancement complet : la génération part, le battement la sonde (prête), le poste la travaille, puis elle est posée.
const LANCE = (nom, produit, controle, serveurPlus, extra) => S('generations:lancer3d', nom, [{ produit, image: U(produit), dos: U(produit + '-dos'), prix: 0.65 }],
  Object.assign({ modele3d: M3D(controle), horloge: HT(), graine: 31, attente: 7000, effets: true, observer: ['elg_products', 'elg_photo_lib', 'sz_generations'],
    serveur: (serveurPlus || []).concat([TNB('lancer3d', { ok: true, id: 't3d_' + produit, cout: 0.65 }), TNB('etat', { ok: true, etat: 'succeeded', glb: 'https://tnb.example/m.glb' })], SERVEUR_OK) }, extra || {}));

module.exports = [
  S('generations:etat', 'vide, sans coquille 3D (et le rattrapage de la page passe)', [], { attente: 21000 }),
  S('generations:etat', 'sans session', [], { session: null, staff: null }),
  S('generations:ouvrir', 'ouvrir la fenêtre', [], { effets: true }),
  S('generations:ouvrir', 'la coquille refuse', [], { effets: true, dockRefus: true }),

  // ── lancer : les refus avant tout coût ──
  S('generations:lancer3d', 'sans droit', [{ produit: 'p1' }], { droits: ['photos'] }),
  S('generations:lancer3d', 'produit inconnu', [{ produit: 'p9' }], { modele3d: M3D() }),
  S('generations:lancer3d', 'sans la coquille 3D', [{ produit: 'p1', image: U('p1'), dos: U('p1-dos') }]),
  S('generations:lancer3d', 'verrou tenu ailleurs', [{ produit: 'p1', image: U('p1'), dos: U('p1-dos') }],
    { modele3d: M3D(), horloge: HT(), graine: 3, serveur: [T('gen_verrou_prendre', { ok: false, tenu: { par: 'Alice', etape: 'étape 4/11' } })] }),
  S('generations:lancer3d', 'sans photo', [{ produit: 'p1', dos: U('p1-dos') }], { modele3d: M3D(), horloge: HT(), graine: 4, serveur: [T('gen_verrou_prendre', { ok: true }), T('gen_verrou_rendre', { ok: true })] }),
  S('generations:lancer3d', 'sans dos', [{ produit: 'p1', image: U('p1') }], { modele3d: M3D(), horloge: HT(), graine: 5, serveur: [T('gen_verrou_prendre', { ok: true }), T('gen_verrou_rendre', { ok: true })] }),
  S('generations:lancer3d', 'dos identique', [{ produit: 'p1', image: U('p1'), dos: U('p1') }], { modele3d: M3D(), horloge: HT(), graine: 6, serveur: [T('gen_verrou_prendre', { ok: true }), T('gen_verrou_rendre', { ok: true })] }),
  S('generations:lancer3d', 'photo d’un format inconnu', [{ produit: 'p1', image: 'ftp://x/y.jpg', dos: U('p1-dos') }], { modele3d: M3D(), horloge: HT(), graine: 7, serveur: [T('gen_verrou_prendre', { ok: true }), T('gen_verrou_rendre', { ok: true })] }),
  S('generations:lancer3d', 'dos illisible', [{ produit: 'p1', image: U('p1'), dos: U('perdu') }], { modele3d: M3D(), horloge: HT(), graine: 8,
    serveur: [R2F(U('perdu'), null)].concat(PHOTOS, [T('gen_verrou_prendre', { ok: true }), T('gen_verrou_rendre', { ok: true })]) }),
  S('generations:lancer3d', '« déjà N aperçus » : avertir', [{ produit: 'p1', image: U('p1'), dos: U('p1-dos'), prix: 'x' }], { modele3d: M3D(), horloge: HT(), graine: 9,
    serveur: PHOTOS.concat([T('gen_verrou_prendre', { ok: true }), T('gen_verrou_rendre', { ok: true }), TNB('lancer3d', { ok: false, motif: 'avertir', deja: 2, deja_cout: 1.3, error: 'déjà 2' }, 409)]) }),
  S('generations:lancer3d', 'prix changé', [{ produit: 'p1', image: U('p1'), dos: U('p1-dos'), prix: 0.5, forcer: 1 }], { modele3d: M3D(), horloge: HT(), graine: 10,
    serveur: PHOTOS.concat([T('gen_verrou_prendre', { ok: true }), T('gen_verrou_rendre', { ok: true }), TNB('lancer3d', { ok: false, motif: 'prix_change', prixReel: 0.65, prixAnnonce: 0.5 }, 409)]) }),
  S('generations:lancer3d', 'The New Black en erreur', [{ produit: 'p1', image: U('p1'), dos: U('p1-dos') }], { modele3d: M3D(), horloge: HT(), graine: 11,
    serveur: PHOTOS.concat([T('gen_verrou_prendre', { ok: true }), T('gen_verrou_rendre', { ok: true }), TNB('lancer3d', { ok: false, error: 'panne' }, 500)]) }),

  // ── lancer : le parcours complet ──
  LANCE('conforme : posé sur la fiche, l’ancien modèle effacé', 'p1'),
  S('generations:etat', 'la file après une génération (le rattrapage interroge le serveur)', [], { modele3d: M3D(), horloge: h + 1000, serveur: SERVEUR_OK }),
  LANCE('teinte hors seuil : posé, noté dans l’historique ; l’ancien rendu remplacé', 'p1', { }, [], { modele3d: M3D({}, { couleur: { ok: true, ecartAvant: 9, ecartApres: 6, rendu: { uniformite: 5.2, ecartPhoto: 4.4, iterations: 2 } } }) }),
  LANCE('dos non conforme : en attente de son accord', 'p2', { apres: { devant: { iou: 0.95 }, dos: { iou: 0.7, motif: 0.1, ecartCouleur: 9 } } }),
  S('generations:lancer3d', 'déjà en attente sur ce produit', [{ produit: 'p2', image: U('p2'), dos: U('p2-dos') }], { modele3d: M3D() }),
  S('generations:etat', 'une en attente', [], { modele3d: M3D(), horloge: h + 1000, serveur: SERVEUR_OK }),

  // ── agir ──
  S('generations:agir', 'introuvable', ['gen_x', 'vu']),
  S('generations:agir', 'vu : sans droit de fiche, permis', ['*', 'vu'], { droits: [], observer: ['sz_generations'] }),
  S('generations:agir', 'retirer : sans droit', ['*', 'retirer'], { droits: ['photos'] }),
  S('generations:agir', 'confirmer celle en attente : posée', ['*', 'confirmer'], { modele3d: M3D(), horloge: HT(), effets: true, serveur: SERVEUR_OK, observer: ['elg_products', 'sz_generations'] }),
  LANCE('structure du dos sous le seuil : en attente', 'p2', { structure: { devant: { contours: 0.3 }, dos: { contours: 0.05 } } }),
  S('generations:agir', 'rejeter celle en attente', ['*', 'rejeter'], { modele3d: M3D(), horloge: HT(), effets: true, serveur: SERVEUR_OK, observer: ['elg_photo_lib', 'sz_generations'] }),
  S('generations:agir', 'interrompre : rien d’actif', ['*', 'interrompre'], { observer: ['sz_generations'] }),
  LANCE('The New Black échoue au sondage', 'p1', {}, [TNB('etat', { ok: false, etat: 'failed', motif: 'tnb_echec', error: 'refus du modèle' }, 200)]),
  LANCE('une étape au poste refuse', 'p1', {}, [], { modele3d: M3D({}, { projeter: { ok: false, detail: 'mémoire insuffisante' } }) }),
  LANCE('dépôt du modèle refusé', 'p1', {}, [{ fichier: 'r2-upload.php', json: { ok: false, error: 'quota' }, si: { folder: 'products' } }]),
  LANCE('la fiche refuse l’aperçu', 'p1', {}, [T('upsert', { error: 'generation_jeton' }, 409)]),
  S('generations:agir', 'retirer les terminées', ['*', 'retirer'], { observer: ['sz_generations'] }),
  S('generations:etat', 'vide après retrait', []),

  // ── refaire la couleur ──
  S('generations:refaireCouleur', 'sans la coquille 3D', ['p1']),
  S('generations:refaireCouleur', 'produit inconnu', ['p9'], { modele3d: M3D() }),
  S('generations:refaireCouleur', 'original absent (jamais gardé)', ['p2'], { modele3d: M3D(), serveur: [T('gen_brut_lire', { ok: true, bruts: {} })] }),
  S('generations:refaireCouleur', 'vérifier seulement', ['p1', { verifier: true }], { modele3d: M3D(), serveur: [T('gen_brut_lire', { ok: true, bruts: { p1: { url: 'https://photos.sandriza.com/brut3d/p1.glb', creeLe: 5, expireLe: 99 } } })] }),
  S('generations:refaireCouleur', 'rattachement refusé', ['p1', { rattacher: GLB }], { modele3d: M3D(), serveur: [R2UP, T('gen_brut_poser', { ok: false, erreur: 'non' })] }),
  S('generations:refaireCouleur', 'sans photo du dos', ['p3'], { modele3d: M3D(), serveur: [T('gen_brut_lire', { ok: true, bruts: { p3: { url: 'https://photos.sandriza.com/brut3d/p3.glb', creeLe: 5, expireLe: 99 } } })] }),
  S('generations:refaireCouleur', 'refaite depuis l’original : posée, coût nul', ['p1'], { modele3d: M3D(), horloge: HT(), graine: 41, attente: 7000, effets: true,
    serveur: [T('gen_brut_lire', { ok: true, bruts: { p1: { url: 'https://photos.sandriza.com/brut3d/p1.glb', creeLe: 5, expireLe: 99 } } })].concat(SERVEUR_OK), observer: ['elg_products', 'sz_generations'] }),
  S('generations:agir', 'retirer avant le rattrapage', ['*', 'retirer']),

  // ── rattraper un aperçu payé et perdu ──
  S('generations:rattraper', 'sans la coquille : rien', [], {}),
  S('generations:rattraper', 'un payé de moins de 24 h repris et posé ; les vieux et les doublons laissés', [], { modele3d: M3D(), horloge: Date.parse('2026-02-01T12:00:00Z'), graine: 51, attente: 7000, effets: true,
    serveur: [TNB('payes3d', { ok: true, payes: [{ produit: 'p2', tnbId: 't3d_perdu', au: '2026-02-01T09:00:00Z', cout: 0.65 }, { produit: 'p2', tnbId: 't3d_vieux', au: '2026-02-01T08:00:00Z' },
      { produit: 'p1', tnbId: 't3d_ancien', au: '2026-01-20T08:00:00Z' }, { produit: 'p9', tnbId: 't3d_x', au: '2026-02-01T10:00:00Z' }, { produit: 'p3', au: '2026-02-01T10:00:00Z' }] }),
      TNB('etat', { ok: true, etat: 'succeeded', glb: 'https://tnb.example/m2.glb' })].concat(SERVEUR_OK), observer: ['elg_products', 'sz_generations'] }),
  S('generations:rattraper', 'sans session', [], { session: null, staff: null }),
];
