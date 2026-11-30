'use strict';
/* Scénarios de parité — l'import de produits (étape 6) : le contexte (fournisseurs configurés d'abord), les fiches en
   attente, préparer une fiche lue chez le fournisseur (normalisée ; prix en $ US au taux de la Banque du Canada — fixe
   au banc), catégorie hors famille, modifier, retirer, préremplir (sans fiche, sans catégorie, déjà créée), estimer,
   traduire (déjà en français : rien ne part ; sinon le serveur répond pour l'IA du site — aucun vrai appel). */
const SESSION = { token: 'jeton-banc', staffId: 's1', id: 's1', firstName: 'Bobby', lastName: 'Banc', expiresAt: 9999999999999, email: 'banc@exemple.ca' };
const STAFF = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca', role: 'admin' };
const T = (op, json, status) => ({ fichier: 'turso-proxy.php', op, json, status });
const H = Date.UTC(2026, 10, 20, 15);
const FOURNISSEURS = [
  { id: 'sup_1', name: 'Textiles Laurier', importSite: 'https://laurier.example.com', importType: 'vetements', importRecherche: 'https://laurier.example.com/search?q={q}' },
  { id: 'sup_2', name: 'Cuirs du Nord' }];
const FICHES = [
  { id: 'imp_1', fournisseurId: 'sup_1', statut: 'attente', categorie: 'robes', cree: '2026-11-18T10:00:00.000Z',
    fiche: { nom: 'Robe portefeuille', description: 'Viscose fluide', prix: 24, devise: 'CAD', tailles: ['S', 'M'], couleurs: ['Noir'], images: ['https://laurier.example.com/a.jpg'], photos: ['https://laurier.example.com/a.jpg'], langue: 'fr' } },
  { id: 'imp_2', fournisseurId: 'sup_1', statut: 'attente', categorie: '', cree: '2026-11-19T10:00:00.000Z', fiche: null },
  { id: 'imp_3', fournisseurId: 'sup_1', statut: 'creee', produitId: 'p9', categorie: 'robes', cree: '2026-11-01T10:00:00.000Z', fiche: { nom: 'Déjà créée' } }];
const BASE = { elg_suppliers: FOURNISSEURS, elg_import_fiches: FICHES, elg_inv_meta: { sizes: ['XS', 'S', 'M', 'L', 'XL'], customColors: { Caramel: '#a0522d' } } };
const OK = { fichier: 'turso-proxy.php', json: { ok: true } };
const S = (op, nom, args, extra) => Object.assign({ nom, op, args, session: SESSION, staff: STAFF, base: BASE, serveur: [OK], horloge: H, graine: 23, effets: true }, extra || {});
const BRUT = { nom: 'Wrap dress', description: 'Fluid viscose wrap dress', prix: 18.5, devise: 'USD', tailles: ['s', 'M', 'XXL'], couleurs: ['black', 'Caramel'],
  images: ['https://laurier.example.com/b1.jpg', 'https://laurier.example.com/b2.jpg', 'https://laurier.example.com/b3.jpg', 'https://laurier.example.com/b4.jpg',
    'https://laurier.example.com/b5.jpg', 'https://laurier.example.com/b6.jpg', 'https://laurier.example.com/b7.jpg'], composition: '100% viscose' };

module.exports = [
  S('import:contexte', 'le contexte', []),
  S('import:contexte', 'sans droit', [], { droits: ['orders'] }),
  S('import:fiches', 'les fiches de Laurier', ['sup_1']),
  S('import:preparer', 'une fiche lue (dollars US, traduite par le serveur)', [{ fournisseurId: 'sup_1', categorie: 'robes', recherche: 'wrap dress', brut: BRUT }],
    { serveur: [T('groq_chat', { ok: true, content: '["Robe portefeuille","Robe portefeuille en viscose fluide"]' }), OK] }),
  S('import:preparer', 'un fournisseur sans site', [{ fournisseurId: 'sup_2', categorie: 'robes' }]),
  S('import:preparer', 'une catégorie hors famille', [{ fournisseurId: 'sup_1', categorie: 'chaussures' }]),
  S('import:preparer', 'une catégorie inconnue', [{ fournisseurId: 'sup_1', categorie: 'zz' }]),
  S('import:preparer', 'en lecture seule', [{ fournisseurId: 'sup_1', categorie: 'robes' }], { droits: ['products'] }),
  S('import:modifier', 'la catégorie', ['imp_2', { categorie: 'hauts' }]),
  S('import:modifier', 'une fiche déjà créée', ['imp_3', { categorie: 'hauts' }]),
  S('import:retirer', 'retirée', ['imp_2']),
  S('import:prefill', 'la fiche Produit préremplie', ['imp_1']),
  S('import:prefill', 'sans fiche lue', ['imp_2']),
  S('import:prefill', 'déjà créée', ['imp_3']),
  S('import:ouvrir', 'dans sa fenêtre', ['imp_1']),
  S('import:ouvrirFournisseur', 'configurer Laurier', ['sup_1']),
  S('import:estimer', 'en dollars US', [{ fournisseurId: 'sup_1', items: [{ prix: 18.5, devise: 'USD' }, { prix: 30, devise: 'CAD' }] }]),
  S('import:traduire', 'déjà en français : rien ne part', [{ textes: ['Robe d’été', 'Chandail ample'], siEtranger: true }]),
];
