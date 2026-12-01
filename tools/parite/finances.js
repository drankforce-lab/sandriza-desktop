'use strict';
/* Scénarios de parité — la gestion financière (étape 7) : calendrier, objectifs, fermeture de caisse, trésorerie,
   prévision, démarque, fiabilité (le serveur répond), encan, rapports d'encan, liquidation, état de compte, impôt,
   comptable (accès partagés — le serveur répond, aucun courriel réel), analyse des produits, marges. Lectures, écritures
   simples, refus de droit et du serveur. Horloge : le 20 novembre 2026. */
const SESSION = { token: 'jeton-banc', staffId: 's1', id: 's1', firstName: 'Bobby', lastName: 'Banc', expiresAt: 9999999999999 };
const STAFF = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca', role: 'admin' };
const T = (op, json, status) => ({ fichier: 'turso-proxy.php', op, json, status });
const H = Date.UTC(2026, 10, 20, 15);
const PRODUITS = [
  { id: 'p1', name: 'Robe Alizé', sku: 'RA', category: 'robes', price: 120, cost: 48, active: true, sizes: ['S', 'M'], colors: ['Bleu'], stock: { 'S-Bleu': 2, 'M-Bleu': 9 }, createdAt: '2025-01-10T10:00:00.000Z' },
  { id: 'p2', name: 'Foulard', sku: 'FO', category: 'accessoires', price: 35, cost: 10, active: true, sizes: ['U'], colors: ['Noir'], stock: { 'U-Noir': 40 }, createdAt: '2024-03-01T10:00:00.000Z' }];
const COMMANDES = [
  { id: 'o1', orderNumber: 'SZ-1001', userId: 'u1', status: 'delivered', total: 137.97, subtotal: 120, createdAt: '2026-11-10T15:00:00.000Z', items: [{ productId: 'p1', name: 'Robe Alizé', size: 'S', color: 'Bleu', quantity: 1, price: 120, subtotal: 120 }], posById: 's1' },
  { id: 'o2', orderNumber: 'SZ-1002', userId: 'u1', status: 'delivered', total: 40.24, subtotal: 35, createdAt: '2026-10-02T15:00:00.000Z', items: [{ productId: 'p2', name: 'Foulard', size: 'U', color: 'Noir', quantity: 1, price: 35, subtotal: 35 }] }];
const BASE = { elg_products: PRODUITS, elg_orders: COMMANDES,
  elg_users: [{ id: 'u1', role: 'customer', firstName: 'Léa', lastName: 'Tremblay', email: 'lea@exemple.ca' }],
  elg_expenses: [{ id: 'exp_1', date: '2026-11-15', category: 'loyer', amount: 1800, tps: 0, tvq: 0 }] };
const OK = { fichier: 'turso-proxy.php', json: { ok: true } };
const S = (op, nom, args, extra) => Object.assign({ nom, op, args, session: SESSION, staff: STAFF, base: BASE, serveur: [OK], horloge: H, graine: 41, effets: true, attente: 200 }, extra || {});
const SANS = { droits: ['orders'] };

module.exports = [
  S('calendrier:mois', 'novembre 2026', [2026, 11]),
  S('calendrier:mois', 'un mois impossible : le mois courant', [2026, 13]),
  S('objectifs:donnees', 'les objectifs', []),
  S('objectifs:etat', 'l’état', []),
  S('objectifs:ecrire', 'sans titre', [{ titre: ' ' }]),
  S('objectifs:supprimer', 'introuvable', ['zz']),
  S('fermeture:donnees', 'la journée', ['2026-11-20']),
  S('fermeture:fermer', 'sans montant compté', [{ jour: '2026-11-20' }]),
  // imprimer le rapport d'une fermeture (la page ouvre une fenêtre et imprime ; le moteur capte le HTML — imprimé en mode natif)
  ...(() => { const FER = Object.assign({}, BASE, { elg_fermetures: [{ id: 'fer_1', jour: '2026-11-19', fond: 200, compte: { especes: 512.35 }, attendu: 510, ecart: 2.35, par: 'Bobby Banc', le: '2026-11-19T22:10:00.000Z' }] });
    return [
      S('fermeture:imprimer', 'le rapport d’une journée fermée', ['fer_1'], { base: FER, fenetre: true }),
      S('fermeture:imprimer', 'introuvable', ['fer_zz'], { base: FER }),
      S('fermeture:imprimer', 'sans droit', ['fer_1'], { base: FER, droits: ['products'], fenetre: true }),
    ]; })(),
  S('tresorerie:donnees', 'la trésorerie', []),
  S('tresorerie:reglages', 'en lecture seule', [{}], SANS),
  S('prevision:donnees', 'la prévision', [{ semaines: 8 }]),
  S('demarque:donnees', 'la démarque', []),
  S('demarque:appliquer', 'rien de choisi', [[], {}]),
  S('fiabilite:rapport', 'le rapport (le serveur répond)', [], { serveur: [T('fiabilite', { ok: true, problemes: [] }), OK] }),
  S('fiabilite:lancer', 'sans droit', [], SANS),
  S('encan:vendre', 'sans produit', [{}]),
  S('encan:gagne', 'le serveur refuse', ['zz'], { serveur: [T('encan_vente_gagne', { error: 'introuvable' }, 404), OK] }),
  S('encan:annuler', 'le serveur refuse', ['zz', 'test'], { serveur: [T('encan_vente_annuler', { error: 'introuvable' }, 404), OK] }),
  S('encan:etat', 'aucune vente', [[]]),
  S('encan:seance', 'sans séance', [{}]),
  S('encanrapports:donnees', 'les rapports', []),
  S('liquidation:donnees', 'la liquidation', [{}]),
  S('liquidation:choix', 'sans produit', [{}]),
  S('liquidation:cats', 'les catégories', [{}]),
  S('liquidation:retirer', 'introuvable', ['zz']),
  S('liquidation:lot', 'un lot vide', [{}]),
  S('liquidation:parCategorie', 'sans catégorie', [{}]),
  S('etat:lire', 'l’état de compte de Léa', ['u1']),
  S('etat:lire', 'introuvable', ['zz']),
  // l'état de compte PAR COURRIEL (le PDF joint : l'application le rend — absent au banc des deux côtés, le document passe dans le corps)
  ...(() => { const NL = Object.assign({}, BASE, { elg_nl_cfg: { fromName: 'Sandriza', fromEmail: 'bonjour@sandriza.com', apiKey: 're_banc' } });
    const RS = (json, status) => ({ fichier: 'resend-proxy.php', json, status });
    return [
      S('etat:courriel', 'au client', ['u1'], { base: NL, serveur: [RS({ id: 'em_1' }), OK] }),
      S('etat:courriel', 'à une autre adresse (droit d’écriture)', ['u1', 'comptable@exemple.ca'], { base: NL, serveur: [RS({ id: 'em_2' }), OK] }),
      S('etat:courriel', 'à une autre adresse sans droit d’écriture : refusé', ['u1', 'pirate@exemple.ca'], { base: NL, droits: ['billing'] }),
      S('etat:courriel', 'sans expéditeur configuré', ['u1'], { base: BASE }),
      S('etat:courriel', 'adresse invalide', ['u1', 'pas-une-adresse'], { base: NL }),
      S('etat:courriel', 'refusé par le service d’envoi', ['u1'], { base: NL, serveur: [RS({ message: 'domaine non vérifié' }, 422), OK] }),
    ]; })(),
  S('impot:donnees', 'l’année 2026', [{ annee: 2026 }]),
  S('impot:profil', 'le profil fiscal', []),
  S('impot:profil:ecrire', 'en lecture seule', [{}], SANS),
  S('impot:memo', 'le mémo', []),
  S('comptable:donnees', 'les accès (le serveur répond)', [], { serveur: [T('comptable', { ok: true, acces: [] }), OK] }),
  S('comptable:creer', 'sans courriel', [{}]),
  S('comptable:revoquer', 'sans jeton', ['']),
  S('comptable:contact', 'sans courriel', [{}]),
  S('comptable:contact-retirer', 'sans courriel', ['']),
  S('analyse:reappro', 'le réassort', [{}]),
  S('analyse:rentabilite', 'la rentabilité', [{}]),
  S('marges:analyser', 'les marges', []),
  S('marges:appliquer', 'rien à appliquer', [[]]),
];
