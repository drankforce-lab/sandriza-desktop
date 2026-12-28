'use strict';
/* Scénarios de parité — le domaine divers (étape 7) : incidents de sécurité, collections, téléphonie (le serveur répond,
   aucun appel réel), assistante (refus et serveur factice, aucun appel payant), exemples de courriels, brouillons, NIP
   (refus : administrateur général requis), listes de produits / collections / codes-barres, statistiques (configuration
   absente), archives, seconde vie, recherche partout, produits en lot, veilleur, verrous, adresse, repli d'un panneau.
   Horloge : le 20 novembre 2026. */
const SESSION = { token: 'jeton-banc', staffId: 's1', id: 's1', firstName: 'Bobby', lastName: 'Banc', expiresAt: 9999999999999 };
const STAFF = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca', role: 'admin' };
const T = (op, json, status) => ({ fichier: 'turso-proxy.php', op, json, status });
const TEL = (action, json, status) => ({ fichier: 'twilio-api.php', action, json, status });
const H = Date.UTC(2026, 10, 20, 15);
const PRODUITS = [
  { id: 'p1', name: 'Robe Alizé', sku: 'RA', category: 'robes', price: 120, cost: 48, active: true, sizes: ['S', 'M'], colors: ['Bleu'], stock: { 'S-Bleu': 2, 'M-Bleu': 9 }, barcodes: { 'S-Bleu': '0001112223334' }, createdAt: '2025-01-10T10:00:00.000Z' },
  { id: 'p2', name: 'Foulard', sku: 'FO', category: 'accessoires', price: 35, cost: 10, active: true, sizes: ['U'], colors: ['Noir'], stock: { 'U-Noir': 40 }, createdAt: '2024-03-01T10:00:00.000Z' }];
const COMMANDES = [
  { id: 'o1', orderNumber: 'SZ-1001', userId: 'u1', status: 'delivered', total: 137.97, subtotal: 120, createdAt: '2026-11-10T15:00:00.000Z', items: [{ productId: 'p1', name: 'Robe Alizé', size: 'S', color: 'Bleu', quantity: 1, price: 120, subtotal: 120 }] },
  { id: 'o2', orderNumber: 'SZ-1002', userId: 'u1', status: 'cancelled', archived: true, total: 40.24, subtotal: 35, createdAt: '2026-10-02T15:00:00.000Z', items: [{ productId: 'p2', name: 'Foulard', size: 'U', color: 'Noir', quantity: 1, price: 35, subtotal: 35 }] }];
const BASE = { elg_products: PRODUITS, elg_orders: COMMANDES,
  elg_users: [{ id: 'u1', role: 'customer', firstName: 'Léa', lastName: 'Tremblay', email: 'lea@exemple.ca' }],
  elg_collections: [{ id: 'c1', name: 'Automne', slug: 'automne', productIds: ['p1'], active: true }] };
const OK = { fichier: 'turso-proxy.php', json: { ok: true } };
const S = (op, nom, args, extra) => Object.assign({ nom, op, args, session: SESSION, staff: STAFF, base: BASE, serveur: [OK], horloge: H, graine: 43, effets: true, attente: 200 }, extra || {});
const SANS = { droits: ['orders'] };
const RIEN = { droits: [] };

module.exports = [
  S('incidents:donnees', 'les incidents', []),
  S('incidents:donnees', 'sans droit', [], SANS),
  S('incidents:ecrire', 'sans droit', ['', { titre: 'Test' }], SANS),
  S('incidents:supprimer', 'sans droit', ['zz'], SANS),
  S('collection:contexte', 'le contexte', []),
  S('collection:lire', 'Automne', ['c1']),
  S('collection:lire', 'aucune fiche', ['']),
  // enregistrer une collection (verrou en modification ; publication « nouvelle collection » et infolettre en création)
  ...(() => { const VOK = [T('lock_acquire', { ok: true }), OK], COL = { name: 'Hiver doux', description: 'Des laines tendres.', season: 'hiver', year: 2026, active: true, coverImage: 'https://photos.sandriza.com/collections/hiver.webp', productIds: ['p1'] };
    return [
      S('collection:enregistrer', 'une nouvelle collection', ['', COL], { observer: ['elg_collections'], attente: 600 }),
      S('collection:enregistrer', 'modifier Automne', ['c1', Object.assign({}, COL, { name: 'Automne doré' })], { serveur: VOK, observer: ['elg_collections'], attente: 600 }),
      S('collection:enregistrer', 'tenue par un collègue', ['c1', COL], { serveur: [T('lock_acquire', { ok: false, heldBy: { staffId: 's2', staffName: 'Alice' } })] }),
      S('collection:enregistrer', 'nom requis', ['', Object.assign({}, COL, { name: '  ' })]),
      S('collection:enregistrer', 'sans droit de créer', ['', COL], { droits: ['collections:edit'] }),
      S('collection:enregistrer', 'lancement sans date valide', ['c1', Object.assign({}, COL, { lancement: { actif: true, le: 'demain' } })], { serveur: VOK }),
    ]; })(),
  S('tel:ia:journal', 'sans droit', [], SANS),
  S('tel:resume', 'le résumé (le serveur répond)', [], { serveur: [TEL('summary', { appels: 3, sms: 2 }), OK] }),
  S('tel:resume', 'le serveur refuse', [], { serveur: [TEL('summary', { error: 'non_configure' }, 400), OK] }),
  S('tel:sms:envoyer', 'sans droit', [{ to: '+15145550000', body: 'Bonjour' }], SANS),
  S('tel:sms:lu', 'lu (le serveur répond)', [{ id: 'sm1' }], { serveur: [TEL('sms-read', { ok: true }), OK] }),
  S('tel:sms:suppr', 'le serveur refuse', [{ id: 'zz' }], { serveur: [TEL('sms-delete', { error: 'introuvable' }, 404), OK] }),
  S('tel:sms:page', 'une page', [{ page: 0, parPage: 10 }], { serveur: [TEL('sms-page', { total: 1, messages: [{ id: 'sm1', body: 'Allo' }] }), OK] }),
  S('tel:vm:lu', 'lu (le serveur répond)', [{ id: 'vm1' }], { serveur: [TEL('vm-read', { ok: true }), OK] }),
  S('tel:vm:suppr', 'sans droit', [{ id: 'vm1' }], SANS),
  S('assistante:demander', 'question vide', ['  ', []]),
  S('assistante:demander', 'sans droit', ['Combien de ventes ?', []], RIEN),
  S('courriels:exemples', 'les exemples (le serveur répond, aucun courriel réel)', [], { serveur: [{ fichier: 'courriel-boutique.php', json: { ok: true, skipped: 'desactive' } }, T('avis_auto_exemples', { ok: true, envoyes: 0 }), T('reveils_exemples', { ok: true, lignes: [] }), OK] }),
  S('brouillon:lire', 'sans portée', ['', '']),
  S('brouillon:lire', 'aucun brouillon', ['produit', 'p1']),
  S('brouillon:ecrire', 'un brouillon', ['produit', 'p1', { nom: 'Robe' }, 60]),
  S('brouillon:ecrire', 'valeurs absentes', ['produit', 'p1', null]),
  S('brouillon:jeter', 'rien à jeter', ['produit', 'p1']),
  S('nip:etat', 'administrateur général requis', []),
  S('nip:ecrire', 'administrateur général requis', ['caisse', '1234']),
  S('nip:retirer', 'administrateur général requis', ['caisse']),
  S('produits:liste', 'la liste', [{}]),
  S('produits:liste', 'sans droit', [{}], SANS),
  S('produits:ouvrir', 'introuvable', ['zz']),
  S('produits:nouveau', 'sans droit', [], SANS),
  S('collections:liste', 'la liste', []),
  S('collections:ouvrir', 'introuvable', ['zz']),
  S('collections:nouvelle', 'sans droit', [], SANS),
  S('codesbarres:liste', 'la liste', [{}]),
  S('codesbarres:produit', 'Robe Alizé', ['p1']),
  S('codesbarres:produit', 'introuvable', ['zz']),
  S('stats:ga', 'non configuré', ['7d']),
  S('stats:telephonie', 'non configurée', [30]),
  S('stats:telephonie', 'sans droit', [30], SANS),
  S('archives:liste', 'les archives', []),
  S('archives:reactiver', 'sans droit', ['o2', true], SANS),
  S('archives:ouvrir', 'retour sans droit', ['retour', 'r1'], SANS),
  S('secondevie:donnees', 'les données', [{}]),
  S('secondevie:traiter', 'sans droit', ['zz', 'accepter'], SANS),
  S('secondevie:regler', 'sans droit', [{}], SANS),
  S('recherche:partout', 'Robe', ['robe']),
  S('recherche:partout', 'Léa (sans accent)', ['lea']),
  S('recherche:partout', 'trop court', ['r']),
  S('produits:lot', 'rien de choisi', [[], { action: 'activer' }]),
  S('produits:lot', 'sans droit', [['p1'], { action: 'activer' }], SANS),
  S('veilleur:annonces', 'sans droit', [5], RIEN),
  S('verrous:liste', 'portée inconnue', [['zz']]),
  S('adresse:suggerer', 'sans droit', ['123 rue'], SANS),
  S('ui:repli', 'nom invalide', [{ nom: 'A B' }]),
  S('ui:repli', 'un panneau replié', [{ nom: 'filtres', replie: true }]),
  // l'identité de la personne connectée
  S('identite', 'la personne connectée', []),
  S('identite', 'un rôle nommé', [], { session: Object.assign({}, SESSION, { role: 'admin', roleLabel: 'Administratrice' }) }),
  S('identite', 'sans nom', [], { session: Object.assign({}, SESSION, { firstName: '', lastName: '' }) }),
  S('identite', 'sans session', [], { session: null, staff: null }),
];
