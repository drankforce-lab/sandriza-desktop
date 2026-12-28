'use strict';
/* Scénarios de parité — domaine Cabine d'essayage (étape 3, réécrit). L'ordre compte : les vignettes recomposées sont
   gardées par essai|mannequin|angle (pont.js _cabApercus ; ctx.etat.cabApercus côté moteur). */
const SESSION = { token: 'jeton-banc', staffId: 's1', id: 's1', firstName: 'Bobby', lastName: 'Banc', expiresAt: 9999999999999 };
const STAFF = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca' };
const { tissu: TISSU, bleu: BLEU, caramel: CARAMEL, kaki: KAKI, ajoure: AJOURE, decale: DECALE, bruit: BRUIT, uni: UNI } = require('./images-banc.json');
const U = (n) => 'https://photos.sandriza.com/products/2026/' + n + '.webp';
const T = (op, json, status) => ({ fichier: 'turso-proxy.php', op, json, status });
const TNB = (action, json, status, extra) => Object.assign({ fichier: 'tnb-proxy.php', action, json, status }, extra || {});
const R2F = (url, img) => ({ fichier: 'r2-upload.php', action: 'fetch', si: { url }, json: img ? { ok: true, dataUrl: img } : { ok: false, error: 'objet introuvable' } });
const VITRINE = (json, extra) => Object.assign({ fichier: 'cabine-vitrine.php', json }, extra || {});
const H1 = 'a'.repeat(64), H2 = 'b'.repeat(64);
const S = (op, nom, args, extra) => Object.assign({ nom, op, args, session: SESSION, staff: STAFF, base: {}, serveur: [] }, extra || {});
const REGLAGES = { ok: true, ouverte: true, version: 'v7', reglages: { types: ['t-shirt', 'veston'], fond: 'studio' } };
const TABLEAU = { ok: true, mannequin: 'm1', pret: false, aFaire: 2, empreintes: { face: H1, dos: H2 },
  angles: [{ angle: 'a0', etat: 'reussi', image: KAKI }, { angle: 'a90', etat: 'reussi', image: U('essai-a90') }, { angle: 'a180', etat: 'attente' }, null, { angle: 'a45', image: DECALE }] };
const FICHIERS = { 'cabine/m1/base-a0.webp': CARAMEL, 'cabine/m1/base-a90.webp': TISSU, 'cabine/m1/base-a180.webp': BLEU };
const PRODUITS = Array.from({ length: 27 }, (_, i) => ({ id: 'c' + i, name: 'Article ' + i, category: i % 5 === 0 ? 'chaussures' : (i % 7 === 0 ? 'accessoires' : 'robes'), active: i !== 3, image: U('c' + i) }))
  .concat([{ id: 'ct', name: 'Tuque laine', category: 'accessoires', active: true }]);

module.exports = [
  // ── l'état pour une fiche ──
  S('cabine:etat', 'sans session', [{ categorie: 'robes' }], { session: null, staff: null }),
  S('cabine:etat', 'chaussures : pas exigée', [{ categorie: 'chaussures', nom: 'Botte', face: U('f') }]),
  S('cabine:etat', 'sans catégorie : pas exigée', [{ nom: 'Robe' }]),
  // (2026-12-03, sa règle : « un accessoire n'a pas besoin de la cabine d'essayage ») même une tuque
  S('cabine:etat', 'accessoire de tête : pas exigée', [{ categorie: 'accessoires', nom: 'Tuque', face: U('f'), dos: U('d') }]),
  S('cabine:etat', 'pas exigée mais « toujours » : photos manquantes (6 vues)', [{ categorie: 'sacs', toujours: true, vues: '6' }],
    { serveur: [TNB('cabineEtat', { ok: false, motif: 'empreinte', error: 'photo inconnue' }, 400)] }),
  S('cabine:etat', 'vignettes recomposées comme en boutique', [{ categorie: 'robes', face: U('face'), dos: U('dos') }],
    { serveur: [TNB('cabineEtat', TABLEAU), R2F(U('essai-a90'), BLEU)], fichiers: FICHIERS }),
  S('cabine:etat', 'gardées en mémoire : la base absente ne change rien', [{ categorie: 'robes' }],
    { serveur: [TNB('cabineEtat', TABLEAU)] }),
  S('cabine:etat', 'essai illisible, base absente : l’essayage brut reste', [{ categorie: 'robes' }],
    { serveur: [TNB('cabineEtat', { ok: true, mannequin: 'm2', angles: [{ angle: 'a0', image: 'data:image/png;base64,AAAA' }, { angle: 'a90', image: KAKI }, { angle: 'a180', image: U('perdu') }] }), R2F(U('perdu'), null)],
      fichiers: { 'cabine/m2/base-a0.webp': CARAMEL, 'cabine/m2/base-a180.webp': CARAMEL } }),
  S('cabine:etat', 'sans mannequin : rien de recomposé', [{ categorie: 'robes' }], { serveur: [TNB('cabineEtat', { ok: true, angles: [{ angle: 'a0', image: UNI }] })] }),
  S('cabine:etat', 'serveur en erreur', [{ categorie: 'robes' }], { serveur: [TNB('cabineEtat', { ok: false, error: 'base occupée' }, 503)] }),
  S('cabine:etat', 'réponse illisible', [{ categorie: 'robes' }], { serveur: [TNB('cabineEtat', null, 502, { brut: '<html>' })] }),

  // ── attester ──
  S('cabine:attester', 'reconnues', [{ face: U('f'), dos: U('d') }], { serveur: [TNB('cabineAttester', { ok: true, face: { reconnue: true }, dos: { reconnue: true } })] }),
  S('cabine:attester', 'refusé', [{}], { serveur: [TNB('cabineAttester', { ok: false, motif: 'super_admin', error: 'Réservé' }, 403)] }),
  S('cabine:attester', 'refus sans motif', [{ face: 'x' }], { serveur: [TNB('cabineAttester', { ok: false }, 500)] }),
  S('cabine:attester', 'sans session', [{}], { session: null, staff: null }),

  // ── essayer ──
  S('cabine:essayer', 'lecture seule : refusé', [{ prixAnnonce: 1 }], { droits: ['photos'] }),
  S('cabine:essayer', 'prix non annoncé', [{ face: U('f') }]),
  S('cabine:essayer', 'prix illisible', [{ prixAnnonce: 'abc' }]),
  S('cabine:essayer', 'lancé (reprise, 6 vues)', [{ face: U('f'), dos: U('d'), angle: 'a90', prixAnnonce: '0.75', produit: 'p1', reprise: 1, vues: '6' }],
    { serveur: [TNB('cabineEssayer', { ok: true, id: 'ess_1', cout: 0.75 })] }),
  S('cabine:essayer', 'en cours ailleurs : on suit', [{ prixAnnonce: 0.5 }], { serveur: [TNB('cabineEssayer', { ok: false, motif: 'en_cours', id: 'ess_9' }, 409)] }),
  S('cabine:essayer', 'en cours sans id : échec', [{ prixAnnonce: 0.5 }], { serveur: [TNB('cabineEssayer', { ok: false, motif: 'en_cours' }, 409)] }),
  S('cabine:essayer', 'prix changé', [{ prixAnnonce: 0.5, vues: 'x' }], { serveur: [TNB('cabineEssayer', { ok: false, motif: 'prix_change', prixReel: 0.8, error: 'prix' }, 409)] }),

  // ── suivre ──
  S('cabine:suivre', 'id invalide', [{ id: 'a b' }]),
  S('cabine:suivre', 'sans saisie', []),
  S('cabine:suivre', 'réussi (jugé à l’arrivée)', [{ id: 'ess_1' }], { serveur: [TNB('etat', { ok: true, etat: 'succeeded', garde: U('garde'), cabineRate: { fond: 3, rejete: false } })] }),
  S('cabine:suivre', 'en cours', [{ id: 'ess_2' }], { serveur: [TNB('etat', { ok: true, etat: 'processing' })] }),
  S('cabine:suivre', 'échoué', [{ id: 'ess_3' }], { serveur: [TNB('etat', { ok: false, etat: 'failed', error: 'refus du modèle' }, 200)] }),
  S('cabine:suivre', 'injoignable', [{ id: 'ess_4' }], { serveur: [TNB('etat', null, 504, { brut: 'délai' })] }),

  // ── rejeter ──
  S('cabine:rejeter', 'lecture seule : refusé', [{ face: H1, dos: H2 }], { droits: ['photos'] }),
  S('cabine:rejeter', 'empreintes invalides', [{ face: H1, dos: 'xyz' }]),
  S('cabine:rejeter', 'rejeté, reprise ouverte (motif coupé)', [{ face: H1, dos: H2, angle: 'a90', motif: 'M'.repeat(200) }], { serveur: [TNB('cabineRejeter', { ok: true, repriseDisponible: 1 })] }),
  S('cabine:rejeter', 'refusé', [{ face: H1, dos: H2 }], { serveur: [TNB('cabineRejeter', { ok: false, motif: 'deja_reprise', error: 'Une seule reprise' }, 409)] }),

  // ── réglages ──
  S('cabine:reglages', 'sans droit', [], { droits: ['orders'] }),
  S('cabine:reglages', 'par la fiche produit (lecture seule)', [], { droits: ['products'], serveur: [VITRINE(REGLAGES)] }),
  S('cabine:reglages', 'administration', [], { serveur: [VITRINE({ ok: true, ouverte: 0 })] }),
  S('cabine:reglages', 'vitrine en échec', [], { droits: ['config-appearance'], serveur: [VITRINE({ ok: false }, { status: 500 })] }),
  S('cabine:reglages', 'vitrine illisible', [], { serveur: [VITRINE(null, { status: 502, brut: '<html>' })] }),
  S('cabine:reglages:ecrire', 'lecture seule : refusé', [{ types: ['t-shirt'] }], { droits: ['config-appearance'] }),
  S('cabine:reglages:ecrire', 'aucun type valable', [{ types: ['<b>', '', null, 'x'.repeat(40)] }]),
  S('cabine:reglages:ecrire', 'tout réglé, cabine ouverte', [{
    types: [' T-Shirt ', 't-shirt', 'Veston', 'pull-over', 'robe d’été', 'Écharpe', 'mauvais!'],
    superpositions: [['t-shirt', 'veston'], ['veston', 't-shirt'], ['t-shirt', 't-shirt'], ['t-shirt', 'inconnu'], ['pull-over', 'Veston'], 'pas une paire'],
    fond: 'cabine/fonds/hiver-2.webp',
    fonds: [{ nom: '  Noël  ', image: 'https://photos.sandriza.com/divers/2026/noel.webp', debut: '12-01', fin: '12-31', promo: 1 },
      { nom: 'Soldes', image: 'https://cdn.sandriza.com/x/soldes.jpg', debut: '2026-07-01', fin: '2026-07-15', actif: false },
      { nom: 'À l’envers', image: 'https://photos.sandriza.com/a.png', debut: '2026-08-10', fin: '2026-08-01' },
      { nom: 'Ailleurs', image: 'https://ailleurs.com/a.png', debut: '01-01', fin: '01-31' },
      { nom: 'Mélangé', image: 'https://photos.sandriza.com/b.png', debut: '01-01', fin: '2026-01-31' },
      { image: 'cabine/fonds/printemps.jpg', debut: '03-20', fin: '06-20' }, null],
    textes: { titreFr: '<b>Essayez</b> en ligne', titreEn: '  Try it  ', sousFr: 'S'.repeat(250), autre: 'x' },
    ouverte: true }],
    { serveur: [T('set_config', { ok: true }), VITRINE({ ok: true, ouverte: false, reglages: {} })], effets: true }),
  S('cabine:reglages:ecrire', 'fermer une cabine déjà fermée : rien de plus', [{ types: ['robe'], fond: 'https://photos.sandriza.com/x.gif', ouverte: false }],
    { serveur: [T('set_config', { ok: true }), VITRINE({ ok: true, ouverte: false })], effets: true }),
  S('cabine:reglages:ecrire', 'fermer une cabine ouverte', [{ types: ['robe'], ouverte: false }],
    { serveur: [T('set_config', { ok: true }), VITRINE({ ok: true, ouverte: true })], effets: true }),
  S('cabine:reglages:ecrire', 'sans changer l’ouverture', [{ types: ['robe'], ouverte: 'oui' }], { serveur: [T('set_config', { ok: true }), VITRINE(REGLAGES)], effets: true }),
  S('cabine:reglages:ecrire', 'le nuage refuse', [{ types: ['robe'] }], { serveur: [T('set_config', { error: 'droit_insuffisant' }, 403)], effets: true }),
  S('cabine:reglages:ecrire', 'vitrine illisible avant l’ouverture', [{ types: ['robe'], ouverte: true }], { serveur: [T('set_config', { ok: true }), VITRINE({ ok: false })], effets: true }),

  // ── les articles ──
  S('cabine:articles', 'sans droit', [], { droits: ['photos'] }),
  S('cabine:articles', 'deux lots de 24', [], { base: { elg_products: PRODUITS }, droits: ['products'],
    serveur: [VITRINE({ ok: true, produits: { c1: { rotation: true, calques: { a0: 1, a90: 1, a180: 1 }, type: 't-shirt' }, c2: { calques: { a0: 1 } }, ct: { type: 'tuque' } } })] }),
  S('cabine:articles', 'par photos', ['photos'], { droits: ['products'], base: { elg_products: [
    { id: 'a', name: 'Cape A', category: 'manteaux', active: false, image: 'https://photos.sandriza.com/products/a.webp', photoDos: 'https://photos.sandriza.com/products/ad.webp' },
    { id: 'b', ref: 'refpubliqueb', name: 'Cape B', category: 'manteaux', active: true, image: 'https://photos.sandriza.com/products/b.webp', additionalImages: { derriere: 'https://photos.sandriza.com/products/bd.webp' } },
    { id: 'c', name: 'Sans dos', category: 'hauts', active: true, image: 'https://photos.sandriza.com/products/c.webp' },
    { id: 'z', name: 'Botte', category: 'chaussures', active: true }] }, serveur: [VITRINE({ ok: true, etats: [2, 0] })] }),
  S('cabine:articles', 'par photos, base muette', ['photos'], { droits: ['products'], base: { elg_products: [
    { id: 'a', name: 'Cape A', category: 'manteaux', active: true, image: 'https://photos.sandriza.com/products/a.webp', photoDos: 'https://photos.sandriza.com/products/ad.webp' }] }, serveur: [VITRINE({ ok: false })] }),
  S('cabine:articles', 'aucun article', [], { base: { elg_products: [{ id: 'z', name: 'Botte', category: 'chaussures', active: true }] } }),
  S('cabine:articles', 'vitrine sans produits', [], { base: { elg_products: PRODUITS.slice(0, 4) }, serveur: [VITRINE({ ok: false }, { status: 500 })] }),

  // ── déposer un fond ──
  S('cabine:fond:deposer', 'lecture seule : refusé', [TISSU], { droits: ['config-appearance'] }),
  S('cabine:fond:deposer', 'pas une image', ['data:image/gif;base64,R0lG']),
  S('cabine:fond:deposer', 'déposé', [BLEU], { serveur: [{ fichier: 'r2-upload.php', json: { ok: true, url: 'https://photos.sandriza.com/divers/2026/fond.webp' } }] }),
  S('cabine:fond:deposer', 'stockage refusé', [CARAMEL], { serveur: [{ fichier: 'r2-upload.php', json: { ok: false, error: 'quota' } }] }),

  // ── les calques ──
  S('cabine:calquer', 'lecture seule : refusé', [{}], { droits: ['photos'] }),
  S('cabine:calquer', 'cabine fermée', [{ face: U('f'), dos: U('d') }], { serveur: [TNB('cabineEtat', { ok: false, motif: 'mannequin_absente' }, 409)] }),
  S('cabine:calquer', 'injoignable', [{ face: U('f') }], { serveur: [TNB('cabineEtat', { ok: false, error: 'panne' }, 500)] }),
  S('cabine:calquer', 'sans empreintes', [{ face: U('f') }], { serveur: [TNB('cabineEtat', { ok: true, angles: [] })] }),
  S('cabine:calquer', 'deux couleurs, dos, déjà faits, silhouette absente, sources refusées', [{ face: U('face'), dos: U('dos'), vues: '6',
    couleurs: [{ face: 'ignorée' }, { face: U('rouge'), dos: U('rouge-dos') }, { face: '' }, { face: 'data:image/png;base64,QQ==' }, null] }],
    { serveur: [
      TNB('cabineEtat', { ok: true, mannequin: 'm1', empreintes: { face: H1, dos: H2 }, silhouettes: ['a0', 'a180', 'a240'],
        calques: { a0: { [U('face')]: U('calque-deja') } },
        angles: [{ angle: 'a0', etat: 'reussi' }, { angle: 'a180', etat: 'reussi' }, { angle: 'a240', etat: 'reussi' }, { angle: 'a90', etat: 'reussi' }, { angle: 'a300', etat: 'echec' }] }),
      TNB('cabineSources', { ok: true, essai: KAKI, reference: CARAMEL, silhouette: AJOURE }, 200, { si: { angle: 'a0' } }),
      TNB('cabineSources', { ok: true, essai: BRUIT, reference: UNI, silhouette: AJOURE }, 200, { si: { angle: 'a180' } }),
      TNB('cabineSources', { ok: false, motif: 'essai_absent', error: 'absent' }, 404, { si: { angle: 'a240' } }),
      R2F(U('rouge'), TISSU), R2F(U('dos'), BLEU), R2F(U('rouge-dos'), null),
      Object.assign(TNB('cabineCalque', { ok: true }), { max: 1 }), TNB('cabineCalque', { ok: false, motif: 'deja' }, 409)] }),
  S('cabine:calquer', 'essai illisible : l’angle échoue pour chaque couleur', [{ face: U('face2'), couleurs: [{}, { face: U('vert') }] }],
    { serveur: [
      TNB('cabineEtat', { ok: true, empreintes: { face: H1, dos: H2 }, silhouettes: ['a0'], angles: [{ angle: 'a0', etat: 'reussi' }] }),
      TNB('cabineSources', { ok: true, essai: 'data:image/png;base64,AAAA', reference: UNI, silhouette: AJOURE })] }),
];
