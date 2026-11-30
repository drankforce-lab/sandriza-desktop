'use strict';
/* Scénarios de parité — la fin de l'étape 3 (suivi des dépenses, plafond, Photoroom, explorateur, panier, moteur de
   lots, migration base64 → R2). Le moteur de lots tient sa file EN MÉMOIRE (comme photos.js _LOTS, chargée vide au
   chargement de la page) : on la remplit par les opérations, et chaque scénario laisse la file au repos. */
const SESSION = { token: 'jeton-banc', staffId: 's1', id: 's1', firstName: 'Bobby', lastName: 'Banc', expiresAt: 9999999999999 };
const STAFF = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca' };
const { tissu: TISSU, ajoure: AJOURE, bleu: BLEU } = require('./images-banc.json');
const U = (n) => 'https://photos.sandriza.com/phototheque/2026/' + n + '.webp';
const T = (op, json, status) => ({ fichier: 'turso-proxy.php', op, json, status });
const LIB = [
  { id: 'q1', code: 'PH-003001', name: 'Robe', src: U('q1') },
  { id: 'q2', code: 'PH-003002', name: 'Jupe', src: U('q2') },
  { id: 'q3', code: 'PH-003003', name: 'Déjà', src: U('q3'), transparent: U('q3-t'), faits: ['detourage'] },
  { id: 'q4', code: 'PH-003004', name: 'Chère', src: U('q4') },
  { id: 'q5', code: 'PH-003005', name: 'Encore', src: U('q5') },
];
const BASE = { elg_photo_lib: LIB };
const AVANT = "{ const h0 = window.__HORLOGE; window.__sIdx = (window.__sIdx || 0) + 1; window.__HORLOGE = 9.8e15 + window.__sIdx * 1e6; "
  + "try { if (typeof Photos !== 'undefined' && Photos._photosDonnees) Photos._photosDonnees({}); } finally { window.__HORLOGE = h0; } }";
const S = (op, nom, args, extra) => Object.assign({ nom, op, args, session: SESSION, staff: STAFF, base: BASE, serveur: [], avant: AVANT }, extra || {});
const FAL = (json, status, extra) => Object.assign({ fichier: 'fal-proxy.php', json, status }, extra || {});
const DETOURER = [{ fichier: 'r2-upload.php', action: 'fetch', json: { ok: true, dataUrl: TISSU } }, FAL({ ok: true, image: AJOURE }, 200, { si: { modele: 'fal-ai/birefnet' } }),
  { fichier: 'r2-upload.php', json: { ok: true, url: U('detouree') } }, T('config_list_upsert', { ok: true }), { fichier: 'tnb-proxy.php', json: { ok: true } }];
const H = 1767268800000;
// l'identifiant du lot « Chères » : heure du scénario + le premier tirage de sa graine (mulberry32, comme le banc)
const MULBERRY = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const ID_CHERES = 'lot_' + (H + 1000).toString(36) + Math.floor(MULBERRY(4)() * 1000).toString(36);
const B64 = 'data:image/png;base64,' + TISSU.split(',')[1];
const PRODUITS64 = [{ id: 'm1', name: 'Robe', sku: 'R1', image: B64, additionalImages: [B64, 'https://x/y.webp'] }, { id: 'm2', name: 'Jupe', image: 'https://x/z.webp', colorVariants: { noir: { main: BLEU } } }, { id: 'm3', name: 'Sans' }];

module.exports = [
  // ── le suivi des dépenses et son plafond ──
  S('fal:suivi', 'sans droit', [], { droits: ['photos'] }),
  S('fal:suivi', 'le résumé (et le vœu du tableau de bord)', [], { voeuFal: 'tnb', serveur: [FAL({ ok: true, mois: 12.5, plafond: { actif: true, mensuel: 50 } })] }),
  S('fal:suivi', 'le journal', ['journal'], { serveur: [FAL({ ok: true, lignes: [{ geste: 'detourage', cout: 0.002 }] })] }),
  S('fal:suivi', 'The New Black', ['tnb'], { serveur: [{ fichier: 'tnb-proxy.php', json: { ok: true, solde: 120, forfait: 'Business' } }] }),
  S('fal:suivi', 'relais en échec', ['autre'], { serveur: [FAL({ ok: false, error: 'base' }, 500)] }),
  S('fal:suivi', 'The New Black illisible', ['tnb'], { serveur: [{ fichier: 'tnb-proxy.php', status: 502, brut: '<html>' }] }),
  S('fal:ouvrir', 'ouvert', [], { effets: true }),
  S('fal:ouvrir', 'sans droit', [], { droits: [] }),
  S('fal:plafondPoser', 'apparence seulement : refusé', [{ actif: true, mensuel: 10 }], { droits: ['config-appearance'] }),
  S('fal:plafondPoser', 'posé (au cent)', [{ actif: 1, mensuel: '42,567' }], { droits: ['config-appearance', 'config-payments:edit'], serveur: [T('set_config', { ok: true })] }),
  S('fal:plafondPoser', 'négatif → 0, énorme → borné', [{ mensuel: -5 }], { droits: ['config-appearance', 'config-system:edit'], serveur: [T('set_config', { ok: true })] }),
  S('fal:plafondPoser', 'borné à un million', [{ actif: true, mensuel: 5e9 }], { serveur: [T('set_config', { ok: true })] }),
  S('fal:plafondPoser', 'le nuage refuse', [{ actif: true, mensuel: 10 }], { serveur: [T('set_config', { error: 'droit_insuffisant' }, 403)] }),
  S('photoroom:compte', 'le compte', [], { serveur: [{ fichier: 'photoroom-proxy.php', json: { ok: true, restant: 40 } }] }),
  S('photoroom:compte', 'refusé', [], { serveur: [{ fichier: 'photoroom-proxy.php', status: 503, json: { ok: false, error: 'Clé absente' } }] }),
  S('explorateur:ouvrir', 'ouvert', [], { effets: true }),
  S('explorateur:ouvrir', 'la coquille refuse', [], { effets: true, dockRefus: true }),
  S('explorateur:ouvrir', 'sans droit', [], { droits: [] }),

  // ── le panier ──
  S('panier:poser', 'lecture seule : refusé', [['q1']], { droits: ['photos'] }),
  S('panier:poser', 'trois photos (une vide écartée)', [['q1', '', 'q2', 'zz']], { horloge: H }),
  S('panier:lire', 'la photo disparue écartée', []),
  S('panier:vider', 'vidé', []),
  S('panier:lire', 'vide', []),
  S('panier:poser', 'pas une liste', ['q1'], { horloge: H }),

  // ── le moteur de lots ──
  S('lots:etat', 'aucun lot', []),
  S('lots:etat', 'sans session', [], { session: null, staff: null }),
  S('lots:creer', 'lecture seule : refusé', [{ quoi: 'detourage', ids: ['q1'] }], { droits: ['photos'] }),
  S('lots:creer', 'traitement inconnu', [{ quoi: 'magie', ids: ['q1'] }]),
  S('lots:creer', 'aucune photo', [{ quoi: 'detourage', ids: [] }]),
  S('lots:creer', 'toutes déjà faites', [{ quoi: 'detourage', ids: ['q3', 'zz'] }]),
  S('lots:creer', 'un lot de deux détourages (la déjà faite écartée), traité en fond', [{ quoi: 'detourage', ids: ['q1', 'q2', 'q3'], priorite: '1' }],
    { horloge: H, graine: 3, attente: 3000, serveur: DETOURER, observer: ['elg_photo_lots', 'elg_photo_lib'] }),
  S('lots:etat', 'le lot fini', []),
  S('lots:agir', 'introuvable', ['lot_x', 'pause']),
  S('lots:agir', 'pause d’un lot fini : refusée', ['*', 'pause']),
  S('lots:creer', 'plafond : la file s’arrête, la photo reste à faire', [{ quoi: 'detourage', ids: ['q4', 'q5'], nom: 'Chères' }],
    { horloge: H + 1000, graine: 4, attente: 2500, serveur: [{ fichier: 'r2-upload.php', action: 'fetch', json: { ok: true, dataUrl: TISSU } },
      FAL({ ok: false, motif: 'plafond', error: 'Plafond mensuel atteint', budget: { reste: 0 } }, 402)], observer: ['elg_photo_lots'] }),
  S('lots:etat', 'en pause, avec sa raison', []),
  S('lots:agir', 'reprendre après le plafond : elle repart et finit', [ID_CHERES, 'reprendre'], { horloge: H + 2000, attente: 3000, serveur: DETOURER, observer: ['elg_photo_lots'] }),
  S('lots:agir', 'reprendre un lot fini : rien à reprendre', [ID_CHERES, 'reprendre']),
  S('lots:agir', 'priorité', [ID_CHERES, 'priorite', true], { observer: ['elg_photo_lots'] }),
  S('lots:agir', 'arrêter (rien n’est détruit)', [ID_CHERES, 'arreter'], { observer: ['elg_photo_lots'] }),
  S('lots:agir', 'geste inconnu', [ID_CHERES, 'danser']),
  S('lots:agir', 'retirer', [ID_CHERES, 'retirer'], { observer: ['elg_photo_lots'] }),
  S('lots:etat', 'après le retrait', []),

  // ── la migration base64 → R2 ──
  S('images:etat', 'sans droit', [], { droits: ['products'] }),
  S('images:etat', 'ce qui reste en base64', [], { base: { elg_products: PRODUITS64 } }),
  S('images:migrer', 'un lot de 2 : déposées, relues, puis la fiche', [{ lot: 2 }], { base: { elg_products: PRODUITS64 }, effets: true,
    serveur: [{ fichier: 'r2-upload.php', action: 'fetch', json: { ok: true, dataUrl: TISSU } }, { fichier: 'r2-upload.php', json: { ok: true, url: 'https://photos.sandriza.com/products/2026/m.webp' } }, T('upsert', { ok: true })],
    observer: ['elg_products'] }),
  S('images:migrer', 'relecture impossible : rien n’est effacé', [{ lot: 1, sauter: ['m1'] }], { base: { elg_products: PRODUITS64 }, effets: true,
    serveur: [{ fichier: 'r2-upload.php', action: 'fetch', json: { ok: false, error: 'introuvable' } }, { fichier: 'r2-upload.php', json: { ok: true, url: 'https://photos.sandriza.com/products/2026/m.webp' } }],
    observer: ['elg_products'] }),
  S('images:migrer', 'dépôt refusé', [{}], { base: { elg_products: PRODUITS64 }, effets: true, serveur: [{ fichier: 'r2-upload.php', json: { ok: false, error: 'quota' } }], observer: ['elg_products'] }),
];
