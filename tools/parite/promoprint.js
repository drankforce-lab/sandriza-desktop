'use strict';
/* Scénarios de parité — l'atelier d'impression promo (étape 5). Le banc compare ce que le MOTEUR fait (écrire un
   modèle, le redimensionner, les réglages, un nouvel élément, dupliquer, supprimer, les formats, un nouveau modèle —
   dont le modèle prêt recto-verso) ; ce qui peint ou imprime passe par la page dans les deux cas (même routine) : on
   n'en garde que les refus de garde et ce qui ne dépend pas d'un rendu. */
const SESSION = { token: 'jeton-banc', staffId: 's1', id: 's1', firstName: 'Bobby', lastName: 'Banc', expiresAt: 9999999999999 };
const STAFF = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca', role: 'admin' };
const T = (op, json, status, extra) => Object.assign({ fichier: 'turso-proxy.php', op, json, status }, extra || {});
const H = Date.UTC(2026, 10, 20, 15);
const HF = Date.UTC(2027, 0, 5, 12);
const BG = { type: 'solid', color: '#ffffff', from: '#ffffff', to: '#efe6d8', angle: 135, src: '', fit: 'cover' };
const EL = { id: 'el_1', kind: 'text', xPct: 10, yPct: 10, wPct: 80, hPct: 30, rot: 0, opacity: 100, locked: false, hidden: false, name: 'Titre', text: 'SOLDES', font: 'Playfair Display', fontPct: 20, weight: 700, color: '#111827', align: 'center', valign: 'middle' };
const MODELES = [
  { id: 'd_1', name: 'Étiquette 3 × 2', type: 'label', w: 3, h: 2, shape: 'rect', corner: 0.05, bg: BG, border: { w: 0, color: '#C49A6C', inset: 0.04 }, safe: 0.06, elements: [EL], createdAt: 1790000000000, updatedAt: 1790000000000 },
  { id: 'd_2', name: 'Pastille', type: 'stick', w: 1.5, h: 1.5, shape: 'circle', corner: 0, bg: BG, border: { w: 0, color: '#C49A6C', inset: 0.04 }, safe: 0.06, elements: [], createdAt: 1790000100000, updatedAt: 1790000100000 }];
const FORMATS = [{ id: 'f_1', name: 'Étiquette maison', type: 'label', w: 2, h: 1, shape: 'rect', corner: 0.05, createdAt: 1790000000000 }];
const BASE = { elg_promo_designs: MODELES, elg_promo_formats: FORMATS };
const S = (op, nom, args, extra) => Object.assign({ nom, op, args, session: SESSION, staff: STAFF, base: BASE, serveur: [], horloge: H, graine: 13, effets: true }, extra || {});
const OK = [{ fichier: 'turso-proxy.php', json: { ok: true } }];

module.exports = [
  // ── les gardes (communes aux deux familles) ──
  S('promo:donnees', 'sans droit', [{}], { droits: ['orders'] }),
  S('promo:lot', 'imprimer exige promotions:edit', ['d_1', 10], { droits: ['promotions'] }),
  S('promo:calibrer', 'calibrer exige promotions:edit', ['d_1', 'scale', 98], { droits: ['promotions'] }),
  // ── écrire un modèle ──
  S('promo:modeleEcrire', 'éléments et fond, sans toucher aux dimensions', ['d_1', { elements: [EL, Object.assign({}, EL, { id: 'el_2', text: '−30 %' })], bg: Object.assign({}, BG, { color: '#000000' }), w: 9, h: 9 }], { serveur: OK, attente: 300 }),
  S('promo:modeleEcrire', 'modèle mal formé', ['d_1', { elements: 'x' }]),
  S('promo:modeleEcrire', 'introuvable', ['zz', { elements: [] }]),
  S('promo:modeleEcrire', 'lecture seule', ['d_1', { elements: [] }], { droits: ['promotions'] }),
  // ── redimensionner ──
  S('promo:redimensionner', 'nouvelles dimensions', ['d_1', '4,25', 2], { serveur: OK, attente: 300 }),
  S('promo:redimensionner', 'un cercle reste un cercle', ['d_2', 2, 5], { serveur: OK, attente: 300 }),
  S('promo:redimensionner', 'trop grand', ['d_1', 41, 2]),
  S('promo:redimensionner', 'trop petit', ['d_1', 0.1, 2]),
  // ── réglages, élément ──
  S('promo:reglages', 'polices et teintes du peintre', []),
  S('promo:elementModele', 'un texte', ['text']),
  S('promo:elementModele', 'un code QR', ['qr']),
  S('promo:elementModele', 'genre inconnu', ['video']),
  // ── dupliquer, supprimer ──
  S('promo:dupliquer', 'une copie en tête', ['d_1'], { serveur: OK, attente: 300 }),
  S('promo:dupliquer', 'introuvable', ['zz']),
  S('promo:supprimer', 'supprimé', ['d_2'], { serveur: OK, attente: 300 }),
  S('promo:supprimer', 'lecture seule', ['d_2'], { droits: ['promotions'] }),
  // ── formats ──
  S('promo:formatEcrire', 'rectangle', [{ nom: ' Prix ', forme: 'rect', w: '2,5', h: 1.25, type: 'stick' }], { serveur: OK, attente: 300 }),
  S('promo:formatEcrire', 'carré', [{ nom: 'Carré', forme: 'square', w: 2 }], { serveur: OK, attente: 300 }),
  S('promo:formatEcrire', 'sans nom', [{ nom: ' ', w: 2, h: 1 }]),
  S('promo:formatEcrire', 'dimensions nulles', [{ nom: 'X', w: 0.1, h: 1 }]),
  S('promo:formatSupprimer', 'supprimé', ['f_1'], { serveur: OK, attente: 300 }),
  S('promo:formatSupprimer', 'introuvable', ['zz']),
  // ── nouveau modèle ──
  S('promo:nouveau', 'depuis un format standard', ['lbl4x2'], { serveur: OK, attente: 300 }),
  S('promo:nouveau', 'depuis un format maison', ['c:f_1'], { serveur: OK, attente: 300 }),
  S('promo:nouveau', 'le modèle prêt recto-verso', ['pret:carte-sandriza'], { serveur: OK, attente: 300 }),
  S('promo:nouveau', 'format introuvable', ['zz']),
  S('promo:nouveau', 'refus du serveur', ['lbl4x2'], { horloge: HF, serveur: [T('config_list_upsert', { error: 'droit_insuffisant' }, 403)], attente: 300 }),
];
