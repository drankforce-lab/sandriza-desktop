'use strict';
/* Scénarios de parité — domaine Métadonnées d'inventaire (étape 2) : les cœurs du site rejoués par le moteur. */
const SESSION = { token: 'jeton-banc', staffId: 's1', id: 's1', firstName: 'Bobby', lastName: 'Banc', expiresAt: 9999999999999 };
const STAFF = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca' };
const T = (op, json, status, max) => ({ fichier: 'turso-proxy.php', op, json, status, max });
const PRODS = [
  { id: 'p1', name: 'Robe', category: 'robes', sizes: ['S', 'M'], colors: ['rouge', 'Saumon fumé'], genre: 'femme', tag: 'lbl:nouveau' },
  { id: 'p2', name: 'Haut', category: 'hauts', sizes: ['XL'], colors: [{ name: 'noir' }], style: 'chic' },
];
const META = { sizes: ['XS', 'S', 'M', 'L', 'XL'], genres: [{ key: 'femme', label: 'Femme' }, { key: 'homme', label: 'Homme' }],
  styles: [{ key: 'chic', label: 'Chic' }], labels: [{ key: 'nouveau', fr: 'Nouveau', en: 'New', color: '#c33' }, { key: 'solde', fr: 'Soldé', color: '#fff' }],
  customColors: { 'saumon fumé': '#e8967a', 'vert sapin': '#1b4d3e' }, colorCodes: { rouge: 'RG', 'saumon fumé': 'RG' }, lowStockDefault: 4, buyMax: 6 };
const BASE = { elg_products: PRODS, elg_inv_meta: META,
  elg_inv_cats: [{ id: 'ic_robes', catKey: 'robes', name: 'Robes', code: 'ROB', color: '#c33' }, { id: 'ic_hauts', catKey: 'hauts', code: 'HAU' }, { id: 'ic_vestes', catKey: 'vestes', name: 'Vestes', code: 'VES' }],
  elg_staff_users: [{ id: 's1', username: 'bobby', adminPrefs: { invcolors_order: ['custom', 'add'], invcolors_collapsed: { builtin: true } } }] };
const OK = [T('config_entree', { ok: true })];
const S = (op, nom, args, extra) => Object.assign({ nom, op, args, session: SESSION, staff: STAFF, base: BASE, serveur: OK, effets: true,
  observer: ['elg_inv_meta', 'elg_inv_cats'] }, extra || {});

module.exports = [
  S('invmeta:donnees', 'tout', []),
  S('invmeta:donnees', 'magasin vide', [], { base: {} }),
  S('invmeta:donnees', 'sans droit', [], { droits: ['orders'] }),
  S('invmeta:donnees', 'lecture seule', [], { droits: ['inventory'] }),
  S('invmeta:sizeAdd', 'ajout et doublons', [{ text: 'xxl, s ,  3xl ,' }]),
  S('invmeta:sizeAdd', 'vide', [{ text: ' , ' }]),
  S('invmeta:sizeAdd', 'refusé par le serveur', [{ text: 'XXL' }], { serveur: [T('config_entree', { error: 'droit_insuffisant' }, 403)] }),
  S('invmeta:sizeAdd', 'sans droit d’écrire', [{ text: 'XXL' }], { droits: ['inventory'] }),
  S('invmeta:sizeRemove', 'utilisée', [{ sz: 'S' }]),
  S('invmeta:sizeRemove', 'libre', [{ sz: 'XS' }]),
  S('invmeta:attrAdd', 'nouveau genre', [{ type: 'genres', key: 'Unisexe ', label: 'Unisexe', labelEN: 'Unisex' }]),
  S('invmeta:attrAdd', 'type inconnu', [{ type: 'pays', key: 'ca', label: 'Canada' }]),
  S('invmeta:attrRemove', 'utilisé', [{ type: 'styles', key: 'chic' }]),
  S('invmeta:attrRemove', 'libre', [{ type: 'genres', key: 'homme' }]),
  S('invmeta:labelAdd', 'nouvelle étiquette', [{ fr: 'Édition limitée', en: 'Limited', color: '#ffeeaa' }]),
  S('invmeta:labelAdd', 'sans nom', [{ fr: '  ' }]),
  S('invmeta:labelRemove', 'utilisée', [{ key: 'nouveau' }]),
  S('invmeta:labelRemove', 'libre', [{ key: 'solde' }]),
  S('invmeta:colorAdd', 'nouvelle couleur', [{ name: 'Bleu pétrole', hex: '#1d5a6c' }]),
  S('invmeta:colorAdd', 'déjà connue', [{ name: 'rouge', hex: '#f00' }]),
  S('invmeta:colorEdit', 'renommer une couleur personnalisée', [{ original: 'vert sapin', name: 'Vert forêt', hex: '#224422' }]),
  S('invmeta:colorRemove', 'utilisée', [{ name: 'saumon fumé' }]),
  S('invmeta:colorRemove', 'libre', [{ name: 'vert sapin' }]),
  S('invmeta:codeSave', 'code en double', [{ name: 'noir', code: 'rg' }]),
  S('invmeta:codeSave', 'code libre', [{ name: 'noir', code: 'nr' }]),
  S('invmeta:codesAssign', 'codes suggérés', []),
  S('invmeta:colorSearch', 'recherche', [{ name: 'Bleu' }]),
  S('invmeta:colorSearch', 'vide', [{ name: ' ' }]),
  S('invmeta:colToggle', 'replier une colonne', [{ key: 'codes' }]),
  S('invmeta:colMove', 'déplacer une colonne', [{ key: 'custom', dir: 1 }]),
  S('invmeta:colMove', 'au bord', [{ key: 'custom', dir: -1 }]),
  S('invmeta:reachatSave', 'seuil et limite', [{ lowStockDefault: '7', buyMax: '3' }]),
  S('invmeta:reachatSave', 'valeurs invalides', [{ lowStockDefault: '-2', buyMax: '0' }]),
  S('invmeta:catSave', 'nouvelle catégorie', [{ name: 'Pantalons', code: 'pan', color: '#336699' }]),
  S('invmeta:catSave', 'code déjà pris', [{ name: 'Robes longues', code: 'ROB' }]),
  S('invmeta:catSave', 'modifier', [{ id: 'ic_vestes', name: 'Vestes et manteaux', code: 'VES' }]),
  S('invmeta:catDelete', 'utilisée', [{ id: 'ic_robes' }]),
  S('invmeta:catDelete', 'libre', [{ id: 'ic_vestes' }]),
  S('invmeta:catDelete', 'introuvable', [{ id: 'ic_zz' }]),
];
