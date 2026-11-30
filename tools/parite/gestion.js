'use strict';
/* Scénarios de parité — les dépenses et les véhicules (étape 6) : la liste, la fiche, les taxes tirées d'un total,
   enregistrer (montant, catégorie et paiement inconnus), supprimer, le brouillon, l'annuaire des fournisseurs (domaine
   réduit à son étiquette), l'ouverture demandée par une autre fenêtre ; les véhicules (nom, dates, odomètre), les
   odomètres annuels, les déplacements (hors service, raison, odomètre), le catalogue. Rien ne touche une image ici :
   le reçu et la lecture d'une facture restent à la page (la lecture appelle l'IA du site — jamais éprouvée au banc). */
const SESSION = { token: 'jeton-banc', staffId: 's1', id: 's1', firstName: 'Bobby', lastName: 'Banc', expiresAt: 9999999999999 };
const STAFF = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca', role: 'admin' };
const T = (op, json, status) => ({ fichier: 'turso-proxy.php', op, json, status });
const H = Date.UTC(2026, 10, 20, 15);
const HF = Date.UTC(2027, 0, 5, 12);
const DEPENSES = [
  { id: 'exp_1', date: '2026-11-15', category: 'loyer', payMethod: 'virement', description: 'Loyer novembre', supplier: 'Immeubles Gagnon', amount: 1800, tps: 0, tvq: 0 },
  { id: 'exp_2', date: '2026-11-10', category: 'vehicule', vehiculeId: 'veh_1', vehCat: 'essence', payMethod: 'card', description: 'Essence', supplier: 'Ultramar', amount: 60.9, tps: 3.05, tvq: 6.07 },
  { id: 'exp_3', date: '2026-10-02', category: 'marketing', payMethod: 'card', description: 'Publicité', supplier: 'Meta', amount: 120, tps: 6, tvq: 11.97, receipt: 'https://photos.sandriza.com/receipts/r3.jpg' }];
const VEHICULES = [{ id: 'veh_1', nom: 'Civic', marque: 'Honda', modele: 'Civic', annee: '2021', plaque: 'ABC123', acquisLe: '2024-03-01', odometreAcquis: 40000,
  odometres: { 2026: { debut: 52000 } }, modeAcquisition: 'achat', prixAvantTaxes: 24000, classeDpa: '10.1', tourisme: true }];
const DEPLACEMENTS = [{ id: 'dep_1', vehiculeId: 'veh_1', date: '2026-11-12', destination: 'Fournisseur Laval', raison: 'fournisseur', km: 64, allerRetour: true }];
const BASE = { elg_expenses: DEPENSES, elg_vehicules: VEHICULES, elg_deplacements: DEPLACEMENTS, elg_veh_changements: [],
  elg_expense_vendors: [{ id: 'canva', cat: 'logiciels', nom: 'Canva', ts: 1 }] };
const OK = { fichier: 'turso-proxy.php', json: { ok: true } };
const S = (op, nom, args, extra) => Object.assign({ nom, op, args, session: SESSION, staff: STAFF, base: BASE, serveur: [OK], horloge: H, graine: 17, effets: true }, extra || {});
const VUE = ['expenses', 'expenses:view'];

module.exports = [
  S('depenses:donnees', 'novembre', [{ annee: '2026', mois: '11' }]),
  S('depenses:donnees', 'sans droit', [{}], { droits: ['orders'] }),
  S('depenses:lire', 'une dépense', ['exp_2']),
  S('depenses:taxes', 'du total taxes comprises', [114.98]),
  S('depenses:taxes', 'sans total', ['']),
  S('depenses:enregistrer', 'une nouvelle dépense', [{ montant: '45.50', date: '2026-11-19', categorie: 'fournitures', paiement: 'card', description: ' Sacs ', fournisseur: 'Uline', tps: '2.28', tvq: '4.54' }]),
  S('depenses:enregistrer', 'catégorie et paiement inconnus', [{ montant: 10, categorie: 'zz', paiement: 'zz', description: 'X' }]),
  S('depenses:enregistrer', 'sans montant', [{ montant: '0', description: 'X' }]),
  S('depenses:enregistrer', 'en lecture seule', [{ montant: 5, description: 'X' }], { droits: VUE }),
  S('depenses:enregistrer', 'modifier l’essence', [{ id: 'exp_2', montant: 62, categorie: 'vehicule', paiement: 'card', description: 'Essence', fournisseur: 'Ultramar', date: '2026-11-10' }]),
  S('depenses:supprimer', 'supprimée', ['exp_1']),
  S('depenses:supprimer', 'introuvable', ['zz']),
  S('depenses:supprimer', 'le serveur refuse', ['exp_1'], { horloge: HF, serveur: [T('config_list_remove', { error: 'droit_insuffisant' }, 403), OK] }),
  S('depenses:brouillonEcrire', 'un brouillon', [{ montant: '12', description: 'Café' }]),
  S('depenses:brouillonLire', 'aucun brouillon', []),
  S('depenses:annuaire', 'l’annuaire', []),
  S('depenses:annuaireEcrire', 'un domaine réduit à son étiquette', [{ id: 'https://www.render.com/billing', categorie: 'web', nom: 'Render' }]),
  S('depenses:annuaireEcrire', 'catégorie inconnue', [{ id: 'render', categorie: 'zz' }]),
  S('depenses:annuaireRetirer', 'retiré', ['canva']),
  S('depenses:ouvrir', 'demandée par une autre fenêtre', ['exp_3']),
  S('vehicules:donnees', 'l’année 2026', ['2026']),
  S('vehicules:ecrire', 'un nouveau véhicule', [{ nom: ' Transit ', marque: 'Ford', annee: '2023', plaque: 'xyz789', acquisLe: '2026-06-01', odometreAcquis: 12000, classeDpa: '10', modeAcquisition: 'achat', prixAvantTaxes: 38000 }]),
  S('vehicules:ecrire', 'sans nom', [{ nom: ' ' }]),
  S('vehicules:ecrire', 'retiré avant d’être acquis', [{ nom: 'X', acquisLe: '2026-06-01', retireLe: '2026-01-01' }]),
  S('vehicules:odometre', 'la fin de 2026', ['veh_1', '2026', { fin: 61000 }]),
  S('vehicules:odometre', 'fin avant le début', ['veh_1', '2026', { fin: 50000 }]),
  S('vehicules:deplacement', 'un déplacement', [{ vehiculeId: 'veh_1', date: '2026-11-18', destination: 'Banque', raison: 'banque', odoDebut: 60000, odoFin: 60018 }]),
  S('vehicules:deplacement', 'avant l’acquisition', [{ vehiculeId: 'veh_1', date: '2024-01-01', destination: 'X', raison: 'banque' }]),
  S('vehicules:deplacement', 'raison inconnue', [{ vehiculeId: 'veh_1', date: '2026-11-18', destination: 'X', raison: 'zz' }]),
  S('vehicules:deplacementOter', 'retiré', ['dep_1']),
  S('vehicules:catalogue', 'le catalogue 2026', ['2026'], { serveur: [{ fichier: 'vpic-proxy.php', json: { ok: true, marques: { Honda: ['Civic', 'CR-V'], Ford: ['Transit'] } } }, OK] }),
  S('vehicules:catalogue', 'le relais est indisponible', ['2026'], { serveur: [{ fichier: 'vpic-proxy.php', json: { ok: false, motif: 'indisponible' } }, OK] }),
  S('vehicules:supprimer', 'encore employé', ['veh_1']),
  S('vehicules:supprimer', 'sans déplacement ni dépense', ['veh_1'], { base: Object.assign({}, BASE, { elg_deplacements: [], elg_expenses: [] }) }),
];
