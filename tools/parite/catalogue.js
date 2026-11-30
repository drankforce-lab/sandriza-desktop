'use strict';
/* Scénarios de parité — la boîte et le catalogue CSV (étape 7) : la boîte (le serveur répond), l'état du catalogue,
   exporter et le modèle (rendus à la fenêtre native), analyser un fichier (refusé, puis lu), les lignes, appliquer
   (rien à appliquer, puis le prix d'un produit), le rapport, réinitialiser ; les refus de droit. */
const SESSION = { token: 'jeton-banc', staffId: 's1', id: 's1', firstName: 'Bobby', lastName: 'Banc', expiresAt: 9999999999999 };
const STAFF = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca', role: 'admin' };
const T = (op, json, status) => ({ fichier: 'turso-proxy.php', op, json, status });
const H = Date.UTC(2026, 10, 20, 15);
const PRODUITS = [
  { id: 'p1', name: 'Robe Alizé', sku: 'RA', category: 'robes', price: 120, cost: 48, active: true, sizes: ['S', 'M'], colors: ['Bleu'], stock: { 'S-Bleu': 2, 'M-Bleu': 0 } },
  { id: 'p2', name: 'Foulard', sku: 'FO', category: 'accessoires', price: 35, active: true, sizes: ['U'], colors: ['Noir'], stock: { 'U-Noir': 5 } }];
const BASE = { elg_products: PRODUITS };
const OK = { fichier: 'turso-proxy.php', json: { ok: true } };
const S = (op, nom, args, extra) => Object.assign({ nom, op, args, session: SESSION, staff: STAFF, base: BASE, serveur: [OK], horloge: H, graine: 37, effets: true, attente: 200 }, extra || {});
const BS = (json) => ({ serveur: [T('bs', json), OK] });

module.exports = [
  // La boîte
  S('boite:reglages', 'les réglages', [], BS({ ok: true, reglages: { prix: 79, articles: 3 } })),
  S('boite:reglagesEcrire', 'le serveur refuse', [{ prix: -1 }], { serveur: [T('bs', { error: 'droit_insuffisant' }, 403), OK] }),
  S('boite:saison', 'la saison', ['2026-12'], BS({ ok: true, saison: '2026-12', abonnees: [] })),
  S('boite:proposer', 'une proposition', [{ abonneeId: 'a1' }], BS({ ok: true, propositions: [] })),
  S('boite:composer', 'composer', [{ abonneeId: 'a1', produits: ['p1'] }], BS({ ok: true })),
  S('boite:valider', 'valider', [{ abonneeId: 'a1' }], BS({ ok: true })),
  S('boite:devalider', 'dévalider', [{ abonneeId: 'a1' }], BS({ ok: true })),
  S('boite:prelever', 'prélever', [{ envoi: '2026-12' }], BS({ ok: true, preleve: 0 })),
  S('boite:produits', 'les produits « robe »', ['robe']),
  // Le catalogue CSV
  S('catalogio:etat', 'l’état', [{}]),
  S('catalogio:etat', 'sans droit', [{}], { droits: ['orders'] }),
  S('catalogio:exporter', 'le catalogue', [{ natif: true, sep: ';' }]),
  S('catalogio:exporter', 'l’inventaire, coût compris', [{ natif: true, sheet: 'inventaire', inclCout: true }]),
  S('catalogio:exporter', 'le coût demandé en lecture seule (il ne sort pas)', [{ natif: true, inclCout: true }], { droits: ['products'] }),
  S('catalogio:modele', 'le modèle', [{ natif: true }]),
  S('catalogio:appliquer', 'rien à appliquer', [{}]),
  S('catalogio:analyser', 'un fichier vide', [{ text: '', nom: 'vide.csv' }]),
  S('catalogio:analyser', 'le prix de la robe', [{ text: 'ID;Nom;Prix\np1;Robe Alizé;125\n', nom: 'prix.csv' }]),
  S('catalogio:lignes', 'les lignes', [{}]),
  S('catalogio:appliquer', 'le prix appliqué', [{}], { attente: 500 }),
  S('catalogio:rapport', 'le rapport', [{ natif: true }]),
  S('catalogio:reinit', 'réinitialiser', []),
  S('catalogio:avis', 'en lecture seule', ['p1'], { droits: ['products'] }),
];
