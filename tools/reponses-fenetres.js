'use strict';

/*
 * CE QUE LE FAUX PONT RÉPOND, FENÊTRE PAR FENÊTRE
 * =============================================================================
 * `executer-page.js` fait tourner le script d'une fenêtre pour voir s'il meurt en
 * silence. Encore faut-il qu'il reçoive des données RESSEMBLANTES : c'est toute la
 * leçon du 2026-08-07. Mon essai de ce jour-là n'avait pas de pont du tout, la
 * réponse était donc un refus, et la fenêtre affichait poliment « État
 * indisponible » — je n'ai jamais atteint le code du dessin, qui était le seul
 * cassé. J'ai éprouvé le chemin d'à côté et j'en ai conclu que tout allait bien.
 *
 * ⚠ UNE FENÊTRE SANS JEU DE RÉPONSES N'EST PAS DÉCLARÉE SAINE : elle est déclarée
 * NON ÉPROUVÉE, et le garde-fou le dit. La différence compte — « je n'ai pas
 * regardé » n'est pas « j'ai regardé et c'est bon », et c'est exactement la
 * confusion qui a laissé passer quatre versions.
 *
 * ⚠⚠ ET UN JEU DE RÉPONSES DOIT ÊTRE ÉPROUVÉ, LUI AUSSI. Écrire un jeu qui ne
 * conduit pas la fenêtre jusqu'à son DESSIN donne le même faux calme : « rien n'a
 * cassé » parce que rien n'a été fait. Deux garde-fous s'en chargent : le compteur
 * d'écritures d'écran (aucune écriture = faute), et la vérification à la main en
 * injectant une variable libre dans la fonction de dessin de la fenêtre — si le
 * contrôle ne l'accuse pas, le jeu ne mène pas là où l'on croit. Les quatre jeux
 * ci-dessous ont passé cette épreuve le 2026-08-07.
 *
 * ⚠⚠⚠ CE QUE CE CONTRÔLE NE COUVRE PAS, ET IL FAUT LE SAVOIR POUR NE PAS S'Y FIER
 * PLUS QU'IL NE LE MÉRITE : il exécute le rendu au CHARGEMENT, pas les gestes de
 * l'usager. Aucun clic, aucune frappe n'est simulée — le faux document rend un
 * élément NEUF à chaque `getElementById`, il n'y a donc pas d'arbre où un événement
 * pourrait remonter. Tout ce qui ne se déclenche que sur un clic ou une saisie
 * (reprise d'une fiche client, boutons de quantité, masque de téléphone, envoi de
 * la vente) reste hors de sa portée.
 * Mesuré le 2026-08-07 : une variable libre injectée dans `remplirClient` de la
 * caisse n'est PAS vue par le contrôle, alors que la même sonde dans la fonction de
 * dessin l'est immédiatement. Ces chemins-là se vérifient à la main, dans
 * l'application — et c'est précisément l'un d'eux qui portait le défaut de la
 * reprise de fiche client.
 *
 * ⚠⚠ MAIS « HORS DE SA PORTÉE » SE MESURE, IL NE S'AFFIRME PAS. Ce même
 * paragraphe a longtemps porté une phrase FAUSSE : que `fournisseur.js` et
 * `collection.js` étaient « les SEULES » fenêtres dont la boîte de reprise
 * d'une saisie soit atteignable sans clic. On les a donc crues seules, et
 * dix-sept boîtes sur dix-huit n'ont été dessinées par rien pendant un mois.
 * La mesure du 2026-09-13 — injecter un brouillon dans les 367 cas et regarder
 * lesquels dessinent la boîte — en compte HUIT. Quatre fois plus.
 * ➡ Une limite écrite dans un commentaire donne surtout une raison de ne pas
 *   chercher. Quand la mesure est à portée de main, c'est elle qui décide —
 *   et `banc-brouillon-reprise.js` la refait maintenant à chaque passage.
 *
 * Pour couvrir une fenêtre de plus : ajouter son fichier ici, avec les réponses
 * de ses opérations. Le contrôle s'y applique aussitôt.
 *
 * DEUX FORMES ACCEPTÉES :
 *   — un objet { 'op:nom': réponse }        → un seul cas, ouvert sans identifiant ;
 *   — un TABLEAU de { nom, id, reponses }   → plusieurs cas d'ouverture.
 * La seconde existe parce qu'ouvrir en CRÉATION et ouvrir en MODIFICATION ne
 * traversent pas le même code : la création ne lit aucune fiche, ne prend aucun
 * verrou et n'affiche aucun journal ; la modification fait les trois.
 *
 * ⚠ LES FORMES DE RÉPONSE SONT CELLES DU SITE, relevées dans `assets/js/pont.js`
 * — pas inventées ici. Un jeu d'essai qui ne ressemble pas à la vraie réponse
 * éprouve une fenêtre qui n'existe pas. Si une opération change de forme là-bas,
 * elle doit changer ici : c'est le prix de l'outil, et il est plus bas que celui
 * d'une fenêtre morte en production.
 *
 * ⚠ LES LIBELLÉS AUSSI (2026-09-29). Un statut, un nom de bloc, un déclencheur
 * ou une ambiance inventés ici (« Diaporama héro », « Fermée », « Expédiée »…)
 * font mesurer un écran qui n'existe pas, et `src/vocabulaire-site.js` ne les
 * traduit pas en anglais. Les libellés ont été recopiés du site ; chaque entrée
 * corrigée nomme sa source (« libellés recopiés de <fichier du site> »).
 */

// ── PIÈCES COMMUNES ─────────────────────────────────────────────────────────
// Les statistiques d'une campagne (2026-10-16), dans la forme de _campagneStatsCoeur + nl-stats.php.
// Huit destinataires : ouvert + cliqué, ouvert seul, livré sans ouverture, rebond, plainte,
// échec d'envoi, désabonné — tous les états que le tableau sait dire.
function STATS_CAMP(o) {
  o = o || {};
  const dest = [
    { courriel: 'marie@example.com', envoi: 'parti', erreur: '', livre: true, ouvertLe: '2026-10-15T23:58:10Z', ouvertures: 3, cliqueLe: '2026-10-16T00:02:41Z', clics: 2, rebond: false, plainte: false, retarde: false, desabonneLe: '' },
    { courriel: 'julie.tremblay@exemple.ca', envoi: 'parti', erreur: '', livre: true, ouvertLe: '2026-10-16T12:20:00Z', ouvertures: 1, cliqueLe: '', clics: 0, rebond: false, plainte: false, retarde: false, desabonneLe: '' },
    { courriel: 'sophie.gagnon@exemple.ca', envoi: 'parti', erreur: '', livre: true, ouvertLe: '2026-10-16T14:05:00Z', ouvertures: 2, cliqueLe: '2026-10-16T14:06:30Z', clics: 1, rebond: false, plainte: false, retarde: false, desabonneLe: '' },
    { courriel: 'nathalie.roy@exemple.ca', envoi: 'parti', erreur: '', livre: true, ouvertLe: '', ouvertures: 0, cliqueLe: '', clics: 0, rebond: false, plainte: false, retarde: true, desabonneLe: '' },
    { courriel: 'adresse.inconnue@exemple.ca', envoi: 'parti', erreur: '', livre: false, ouvertLe: '', ouvertures: 0, cliqueLe: '', clics: 0, rebond: true, plainte: false, retarde: false, desabonneLe: '' },
    { courriel: 'pas.interessee@exemple.ca', envoi: 'parti', erreur: '', livre: true, ouvertLe: '2026-10-16T01:10:00Z', ouvertures: 1, cliqueLe: '', clics: 0, rebond: false, plainte: true, retarde: false, desabonneLe: '2026-10-16T01:11:00Z' },
    { courriel: 'catherine.cote@exemple.ca', envoi: 'echec', erreur: 'Resend : 422 adresse invalide', livre: false, ouvertLe: '', ouvertures: 0, cliqueLe: '', clics: 0, rebond: false, plainte: false, retarde: false, desabonneLe: '' },
    { courriel: 'valerie.morin@exemple.ca', envoi: 'parti', erreur: '', livre: true, ouvertLe: '2026-10-17T15:40:00Z', ouvertures: 1, cliqueLe: '', clics: 0, rebond: false, plainte: false, retarde: false, desabonneLe: '2026-10-17T15:42:00Z' },
  ];
  const vide = !!o.vide;
  const engagement = {
    ok: true, campagne: 'camp_0006', suivi: true, branche: !o.sansSecret,
    premierEvenement: vide ? '2026-10-16T18:00:00Z' : '2026-10-15T23:50:00Z',
    livres: vide ? 0 : 6, ouverts: vide ? 0 : 5, cliques: vide ? 0 : 2, rebonds: vide ? 0 : 1, plaintes: vide ? 0 : 1, retardes: vide ? 0 : 1,
    clicsTotal: vide ? 0 : 3, ouverturesTotal: vide ? 0 : 8,
    liens: vide ? [] : [
      { lien: 'https://www.sandriza.com/#shop/robes?utm_source=infolettre&utm_campaign=automne-2026', clics: 2, personnes: 2 },
      { lien: 'https://www.sandriza.com/#product/robe-elegance-mi-longue', clics: 1, personnes: 1 },
    ],
    jours: vide ? [] : [{ jour: '2026-10-15', ouvertures: 1 }, { jour: '2026-10-16', ouvertures: 3 }, { jour: '2026-10-17', ouvertures: 1 }],
    heures: vide ? [] : [
      { heure: '2026-10-15T23', ouvreurs: 1, cliqueurs: 0 }, { heure: '2026-10-16T00', ouvreurs: 0, cliqueurs: 1 },
      { heure: '2026-10-16T01', ouvreurs: 1, cliqueurs: 0 }, { heure: '2026-10-16T12', ouvreurs: 1, cliqueurs: 0 },
      { heure: '2026-10-16T14', ouvreurs: 1, cliqueurs: 1 }, { heure: '2026-10-17T15', ouvreurs: 1, cliqueurs: 0 },
    ],
    destinataires: vide ? [] : dest,
  };
  return { ok: true, id: 'camp_0006', nom: 'Campagne Automne 2026', sujet: 'Les nouveautés d’automne sont arrivées',
    envoyeeLe: '2026-10-15T23:47:00Z', segment: 'Tous les abonnés', canal: 'email', partis: 8, echecs: 1, code: vide ? '' : 'AUTOMNE15',
    destinataires: vide ? dest.map((d) => Object.assign({}, d, { livre: false, ouvertLe: '', ouvertures: 0, cliqueLe: '', clics: 0, rebond: false, plainte: false, retarde: false, desabonneLe: '' })) : dest,
    resultats: vide ? { codeCommandes: 0, codeRevenu: 0, codeRabais: 0, destCommandes: 0, destRevenu: 0, desabonnes: 0 }
      : { codeCommandes: 2, codeRevenu: 214.85, codeRabais: 37.92, destCommandes: 3, destRevenu: 304.84, desabonnes: 2 },
    engagement, engagementErreur: '',
    audience: { actifsAujourdhui: 412, gagnes7j: 9, perdus7j: 2 } };
}
// Les frais de véhicule des Dépenses (2026-10-02) : les véhicules inscrits au
// registre et les types de frais, dans la forme de `_depensesDonnees`
// (expenses.js) — `{ id, nom, retire }` et `{ cle, nom }`, noms recopiés de
// vehicules.js (TYPES). Partagés par les cas de depenses.js.
const VEH_DEPENSES = [
  { id: 'veh_civic', nom: 'Civic 2021', retire: false },
  { id: 'veh_transit', nom: 'Transit Connect', retire: false },
  { id: 'veh_corolla', nom: 'Corolla 2015', retire: true },
];
const TYPES_VEHICULE = [
  { cle: 'essence', nom: 'Essence / recharge' },
  { cle: 'entretien', nom: 'Entretien (huile, pneus, lavage)' },
  { cle: 'reparations', nom: 'Réparations' },
  { cle: 'assurance', nom: 'Assurance' },
  { cle: 'immatriculation', nom: 'Immatriculation et permis' },
  { cle: 'interets', nom: 'Intérêts sur le prêt auto' },
  { cle: 'location', nom: 'Location (crédit-bail)' },
  { cle: 'stationnement', nom: 'Stationnement (affaires)' },
  { cle: 'peage', nom: 'Péages (affaires)' },
  { cle: 'autre', nom: 'Autre frais de véhicule' },
];
// Les chiffres fiscaux d'une annee garnie, partages par les cas de impot.js.
const DONNEES_IMPOT = {
          ok: true, annee: 2026, annees: [2026, 2025], onglet: 'taxes', peutModifier: true,
          profil: { complet: true, nom: 'Sandriza', neq: '1234567890',
            tps: '123456789 RT0001', tvq: '1234567890 TQ0001' },
          taxes: {
            ventesNettes: '42 180,00 $', nbCommandes: 137,
            tps: '2 109,00 $', tvq: '4 207,46 $', total: '6 316,46 $',
            rembourse: '412,55 $', nbRemb: 3, rembSousTotal: '360,00 $',
            rembTps: '18,00 $', rembTvq: '35,91 $',
            cti: '210,93 $', rti: '420,80 $', ctiTotal: '631,73 $',
            tpsRemettre: '1 898,07 $', tvqRemettre: '3 786,66 $',
            totalRemettre: '5 684,73 $', enFaveur: false, aucunCredit: false,
            souSeuil: false, seuil: '30 000,00 $',
            // ⚠ La PST : elle ne se declare PAS sur les memes formulaires.
            pst: [{ province: 'BC', montant: '84,20 $' }, { province: 'SK', montant: '31,05 $' }],
            trimestres: [
              { libelle: 'T1 — jan · fév · mar', indice: 0, n: 30, net: '9 100,00 $', tps: '455,00 $', tvq: '907,73 $', total: '1 362,73 $' },
              { libelle: 'T2 — avr · mai · juin', indice: 1, n: 41, net: '12 400,00 $', tps: '620,00 $', tvq: '1 236,90 $', total: '1 856,90 $' },
              { libelle: 'T3 — juil · août · sep', indice: 2, n: 39, net: '11 980,00 $', tps: '599,00 $', tvq: '1 194,90 $', total: '1 793,90 $' },
              { libelle: 'T4 — oct · nov · déc', indice: 3, n: 27, net: '8 700,00 $', tps: '435,00 $', tvq: '867,83 $', total: '1 302,83 $' },
            ],
            mensuel: [
              { mois: 'Janvier', n: 9, net: '2 800,00 $', tps: '140,00 $', tvq: '279,30 $' },
              { mois: 'Février', n: 10, net: '3 100,00 $', tps: '155,00 $', tvq: '309,23 $' },
              { mois: 'Mars', n: 11, net: '3 200,00 $', tps: '160,00 $', tvq: '319,20 $' },
            ],
          },
          revenus: {
            brut: '43 900,00 $', remises: '1 360,00 $', rembourse: '360,00 $', nbRemb: 3,
            livraison: '1 240,00 $', totalRevenus: '43 420,00 $',
            depenses: '9 870,00 $', benefice: '33 550,00 $', perte: false,
            categories: [
              { libelle: 'Site web, logiciels (SaaS)', ligne: '9270', montant: '1 240,00 $' },
              { libelle: 'Publicité', ligne: '8521', montant: '5 400,00 $' },
              { libelle: 'Livraison, transport, messagerie', ligne: '9275', montant: '3 230,00 $' },
            ],
            mensuel: [
              { mois: 'Jan', net: '2 800,00 $', brutN: 2800 },
              { mois: 'Fév', net: '3 100,00 $', brutN: 3100 },
              { mois: 'Mar', net: '3 200,00 $', brutN: 3200 },
            ],
            maxMois: 3200,
          },
          square: { brut: '48 200,00 $', frais: '1 410,00 $', net: '46 790,00 $', n: 131 },
        };

// Une image VALIDE, À LA TAILLE D'UNE VRAIE PHOTO (1200 × 1600, 2026-09-30).
// Elle valait un pixel : plusieurs fenêtres posent la source d'une photo dans un
// attribut, et c'était assez pour qu'elle « arrive ». Mais un pixel ne montre RIEN
// de la mise en page — le Studio débordait de 447 px avec une vraie photo, et
// aucune sonde ne pouvait le voir. Un SVG déclaré en 1200 × 1600 pèse quelques octets.
const LOGO_BANDEAU = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="800" height="240"><text x="400" y="150" font-family="Georgia" font-size="110" text-anchor="middle" fill="#2d3a6b" letter-spacing="18">SANDRIZA</text></svg>');
const LOGO_CARRE = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><circle cx="256" cy="256" r="200" fill="none" stroke="#2d3a6b" stroke-width="18"/><text x="256" y="300" font-family="Georgia" font-size="170" text-anchor="middle" fill="#b0303f">S</text></svg>');
const IMAGE = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1600">'
  + '<rect width="1200" height="1600" fill="#d9ccb9"/>'
  + '<ellipse cx="600" cy="820" rx="250" ry="560" fill="#3a2d22"/></svg>');
// Verrou obtenu. ⚠ La forme est { obtenu, horsLigne, parQui } — PAS un booléen :
// `_lockTake` du site rend un objet, et le pont le traduit ainsi.
const VERROU = { ok: true, obtenu: true, horsLigne: false, parQui: '' };
// libellé du rôle recopié de staff.js (ROLES.admin.label) — « Administratrice » n'existe pas au site.
const IDENTITE = { ok: true, nom: 'Brigitte Brousseau', role: 'Administrateur' };

/* La table des reseaux, telle que `nl:epingleDonnees` la rend (#115).
   ⚠ LES TROIS SONT PRESENTS, ET PAS SEULEMENT LE PREMIER. Instagram y est pour
   son `lienCliquable: false` : c est le SEUL cas ou l ecran doit retirer le
   champ du lien et poser un avis a la place. Un harnais qui n aurait que
   Pinterest validerait un ecran dont cette branche ne s execute jamais. */
const RESEAUX_PUB = [
  { cle: 'pinterest', nom: 'Pinterest', largeur: 1000, hauteur: 1500,
    titre: 100, description: 300, lienCliquable: true, diapos: [1, 1] },
  { cle: 'instagram', nom: 'Instagram', largeur: 1080, hauteur: 1350,
    titre: 0, description: 2000, lienCliquable: false, diapos: [1, 1] },
  { cle: 'facebook', nom: 'Facebook', largeur: 1200, hauteur: 630,
    titre: 0, description: 1200, lienCliquable: true, diapos: [1, 1] },
  /* ⚠ TIKTOK EST LE SEUL A PLUSIEURS DIAPOS (#115) : il est ici pour que
     l ecran dessine sa bande de diapos, ses boutons + et ✕, et son compteur
     << Diapo 2 sur 4 >>. Sans lui dans le harnais, toute cette moitie du code
     ne s executerait dans aucun banc. */
  { cle: 'tiktok', nom: 'TikTok', largeur: 1080, hauteur: 1920,
    titre: 0, description: 2000, lienCliquable: false, diapos: [3, 6] },
];

/* Jeu commun aux deux cas de SEGMENTS (liste et constructeur). Il porte les
   CHAMPS avec leur `type` — c'est lui qui décide du contrôle de valeur dessiné
   (nombre, catégorie, segment automatique, oui/non, texte) — et deux segments
   dont l'un est DÉJÀ UTILISÉ par une campagne, l'autre de portée NULLE : sans
   ces deux cas, ni le refus de suppression ni l'alerte « n'enverrait rien » ne
   seraient jamais dessinés. */
const SEGMENTS_JEU = {
  ok: true, peutModifier: true, abonnesActifs: 412,
  champs: [
    { cle: 'totalDepense', nom: 'Total dépensé', type: 'nombre', unite: '$',
      ops: [{ cle: 'gte', nom: 'au moins' }, { cle: 'lte', nom: 'au plus' }] },
    { cle: 'nbCommandes', nom: 'Nombre de commandes', type: 'nombre', unite: '',
      ops: [{ cle: 'gte', nom: 'au moins' }, { cle: 'lte', nom: 'au plus' }] },
    { cle: 'joursDepuisAchat', nom: 'Dernier achat il y a', type: 'nombre', unite: 'jours',
      ops: [{ cle: 'lte', nom: 'au plus' }, { cle: 'gte', nom: 'au moins' }] },
    { cle: 'categorie', nom: 'A acheté dans la catégorie', type: 'categorie', unite: '',
      ops: [{ cle: 'eq', nom: 'est' }, { cle: 'neq', nom: 'n’est pas' }] },
    { cle: 'province', nom: 'Province', type: 'texte', unite: '',
      ops: [{ cle: 'eq', nom: 'est' }, { cle: 'neq', nom: 'n’est pas' }] },
    { cle: 'ville', nom: 'Ville', type: 'texte', unite: '',
      ops: [{ cle: 'eq', nom: 'est' }, { cle: 'contient', nom: 'contient' }] },
    { cle: 'segmentCalcule', nom: 'Segment automatique', type: 'segauto', unite: '',
      ops: [{ cle: 'eq', nom: 'est' }, { cle: 'neq', nom: 'n’est pas' }] },
    { cle: 'consentementSms', nom: 'Consentement SMS', type: 'booleen', unite: '',
      ops: [{ cle: 'eq', nom: 'est' }] },
  ],
  segmentsAuto: [
    { cle: 'prospect', nom: 'Prospect (aucun achat)' },
    { cle: 'nouveau', nom: 'Nouveau (1 commande)' },
    { cle: 'regulier', nom: 'Régulier (2 à 4 commandes)' },
    { cle: 'vip', nom: 'VIP (5+ commandes ou 500 $+)' },
    { cle: 'inactif', nom: 'Inactif (aucun achat depuis 90 j)' },
  ],
  categories: [{ cle: 'robes', nom: 'Robes' }, { cle: 'hauts', nom: 'Hauts' },
    { cle: 'manteaux', nom: 'Manteaux' }],
  segments: [
    { id: 'seg_0001', nom: 'Clients robes, 300 $+',
      criteres: [{ champ: 'totalDepense', op: 'gte', valeur: 300 },
        { champ: 'categorie', op: 'eq', valeur: 'robes' }],
      phrase: 'Total dépensé au moins 300 $ · A acheté dans la catégorie est robes',
      compte: 14, creeLe: '2026-08-14T10:00:00Z', utilisePar: 2 },
    { id: 'seg_0002', nom: 'VIP inactives',
      criteres: [{ champ: 'segmentCalcule', op: 'eq', valeur: 'inactif' },
        { champ: 'nbCommandes', op: 'gte', valeur: 5 }],
      phrase: 'Segment automatique est Inactif · Nombre de commandes au moins 5',
      compte: 0, creeLe: '2026-08-14T11:00:00Z', utilisePar: 0 },
  ],
};

/* Le catalogue que rend nl:blocsCatalogue — la FORME réelle : neuf types, avec
   leur libellé, leur pictogramme et les valeurs de départ d un bloc neuf.
   ⚠ Les défauts viennent du SITE en usage réel (BDEF, newsletter.js) : les
   recopier ici ne crée pas une seconde vérité, c est un jeu d essai. */
const BLOCS_CATALOGUE = { ok: true,
  types: [
    { cle: 'heading', label: 'Titre', icone: 'H\u2081',
      defaut: { type: 'heading', text: 'Mon titre', size: 'h1', align: 'center', color: '#111111' } },
    { cle: 'text', label: 'Texte', icone: '\u00b6',
      defaut: { type: 'text', content: 'Mon texte...', align: 'left' } },
    { cle: 'button', label: 'Bouton', icone: '\u25b6',
      defaut: { type: 'button', text: 'Cliquer ici', url: '{{shopUrl}}', bgColor: '#C49A6C', textColor: '#ffffff', align: 'center' } },
    { cle: 'divider', label: 'S\u00e9parateur', icone: '\u2014', defaut: { type: 'divider' } },
    { cle: 'spacer', label: 'Espacement', icone: '\u2195', defaut: { type: 'spacer', height: 24 } },
    { cle: 'codeBox', label: 'Encadr\u00e9 code', icone: '\ud83d\udd11',
      defaut: { type: 'codeBox', label: 'Code promo', code: '{{promoCode}}', note: '' } },
    { cle: 'discountHero', label: 'Banni\u00e8re r\u00e9duction', icone: '%',
      defaut: { type: 'discountHero', subtitle: 'Offre limit\u00e9e', percent: '{{discountPercent}}', label2: 'de r\u00e9duction' } },
    { cle: 'highlightBox', label: 'Encadr\u00e9 info', icone: '\ud83d\udce6',
      defaut: { type: 'highlightBox', icon: '', title: 'Titre', desc: 'Description', code: '' } },
    { cle: 'rawHtml', label: 'HTML libre', icone: '<>', defaut: { type: 'rawHtml', content: '' } },
  ],
  modeles: {
    welcome: [
      { type: 'heading', text: 'Bienvenue, {{firstName}} !', size: 'h1', align: 'center', color: '#111111' },
      { type: 'text', content: 'Nous sommes ravies de vous accueillir.', align: 'left' },
      { type: 'button', text: 'D\u00e9couvrir \u2192', url: '{{shopUrl}}', bgColor: '#C49A6C', textColor: '#ffffff', align: 'center' },
    ],
  } };

/* ══ LA REPRISE D'UNE SAISIE — LA PIÈCE COMMUNE ════════════════════════════
 * La forme vient de `brouillonLire` dans `assets/js/pont.js` :
 * { ok, brouillon, ts, profil, ilYaMin }.
 *
 * ⚠ `profil` compte AUTANT que `brouillon`, et pour une autre raison. Sans
 * lui, `_BR_PROFIL` n'est jamais posé dans `socle.js` — or c'est la seule
 * chose qui dira OÙ écrire si la session tombe ensuite. Un faux pont qui rend
 * `{ ok:true }` tout nu laisse donc DEUX chemins non éprouvés, pas un.
 *
 * ⚠ 47 minutes : assez pour que `_brIlYa` compose « il y a 47 minutes »
 * plutôt qu'une de ses formes courtes. C'est ce que les cas exigent — sans
 * cette vérification, on laisserait passer une durée affichée à vide.
 */
const REPRISE = { ok: true, profil: 'drankforce@gmail.com', ts: 1757000000000, ilYaMin: 47 };

/* ⚠ LE CHEMIN « RIEN À REPRENDRE », AVEC SA VRAIE FORME — et il n'est pas
   équivalent à l'absence de réponse. Sans cette ligne, le faux pont rend
   `{ ok:true }` : assez pour que la fenêtre n'affiche rien, mais SANS
   `profil`. Le calme est le même, la couverture non. */
const RIEN_A_REPRENDRE = { ok: true, brouillon: null, profil: 'drankforce@gmail.com' };

const JEU = {
  'imprimantes.js': {
    'imprimantes:etat': {
      // ⚠ `natif: true` EST LE CAS RÉEL, et le jeu d'essai doit être le cas réel.
      // Une fenêtre native ne s'ouvre que dans l'application : il n'y a donc jamais
      // d'agent d'impression séparé, et la carte qui l'annonçait a été retirée le
      // 2026-08-07. Éprouver avec `natif: false` reviendrait à éprouver un chemin
      // que personne ne prend — l'erreur exacte qui a coûté quatre versions.
      natif: true, poste6: 'a1b2c3',
      ok: true, disponible: true, poste: 'CAISSE-1',
      version: '1.4.0', versionDisponible: '1.4.0',
      aidePdf: true, aidePdfNom: 'SumatraPDF',
      // Les TROIS usages, dont un sans imprimante associée et un au format Lettre :
      // c'est le cas qui a cassé, et un jeu d'essai qui n'a qu'un service ne
      // l'aurait pas reproduit.
      // libellés recopiés de printagent.js (KINDS[…].label, via pont.js imprimantesEtat)
      services: [
        { cle: 'barcode', titre: 'Codes-barres', imprimante: 'Zebra ZD220', largeurPo: 2, hauteurPo: 1 },
        { cle: 'shipping', titre: "Étiquettes d'expédition", imprimante: '', largeurPo: 4, hauteurPo: 6 },
        { cle: 'invoice', titre: 'Factures (8,5 × 11 po)', imprimante: 'HP LaserJet', largeurPo: 8.5, hauteurPo: 11 },
      ],
    },
    'imprimantes:liste': {
      ok: true,
      imprimantes: [
        { nom: 'Zebra ZD220', defaut: false, virtuelle: false },
        { nom: 'HP LaserJet', defaut: true, virtuelle: false },
        // Une virtuelle, pour que le rangement à part soit réellement parcouru.
        { nom: 'Microsoft Print to PDF', defaut: false, virtuelle: true },
      ],
    },
    'imprimantes:definir': { ok: true, imprimante: 'Zebra ZD220' },
    'imprimantes:tester': { ok: true },
    'identite': { ok: true, nom: 'Essai', role: 'admin' },
  },

  /* ── LE COMPTE DE PAIEMENT (#118) ────────────────────────────────────────
     ⚠⚠ CET ÉCRAN N'AVAIT AUCUN JEU DE RÉPONSES depuis sa naissance en 6.3.0.
     `verifier-fenetres` le disait à chaque passage — « compile — exécution NON
     éprouvée » — et personne ne l'a lu comme ce que c'était : le seul écran qui
     RACONTE L'ARGENT n'était exécuté par aucun banc. Il a fallu qu'il signale
     « compte de paiement ne fonctionne pas » pour qu'on y revienne.
     ⚠ La forme est relevée dans `Payments._comptePaiementDonnees`
     (assets/js/payments.js), PAS inventée ici : un jeu qui invente sa forme
     éprouve la fenêtre contre une réponse que le site n'enverra jamais.
     ⚠ DEUX LIGNES POUR UNE VENTE, c'est la règle de l'écran : le brut entre,
     les frais sortent. Un jeu à une seule ligne laisserait ce cas jamais
     dessiné — et c'est justement ce que la fenêtre explique sous son titre. */
  'comptepaiement.js': {
    'paiements:compte': {
      ok: true,
      annee: 2026, annees: [2026, 2025], connecte: true, charge: true,
      mode: 'production', bacASable: false,
      controle: { equilibre: true, ecart: 0 },
      // libellés recopiés de comptepaiement.js (NATURES[…].fr)
      natures: { vente: 'Vente', frais: 'Frais de traitement', remboursement: 'Remboursement',
        fraisRetenu: 'Frais retenus', depot: 'Dépôt à la banque' },
      mouvements: [
        { date: '2026-09-02', nature: 'vente', ref: 'sq_8891', libelle: 'Commande ord_0041', effet: 206.85, solde: 206.85 },
        { date: '2026-09-02', nature: 'frais', ref: 'sq_8891', libelle: 'Frais de traitement', effet: -6.31, solde: 200.54 },
        { date: '2026-09-07', nature: 'remboursement', ref: 'rb_0012', libelle: 'Retour partiel', effet: -89.95, solde: 110.59 },
        { date: '2026-09-07', nature: 'frais_retenus', ref: 'rb_0012', libelle: 'Frais retenus au remboursement', effet: 2.91, solde: 113.50 },
        { date: '2026-09-12', nature: 'depot', ref: 'dep_0003', libelle: 'Virement vers la banque', effet: -100, solde: 13.50 },
      ],
      resume: { solde: 13.50, ventes: 206.85, frais: 6.31, remboursements: 89.95,
        fraisRetenus: 2.91, depots: 100, soldeIncomplet: false },
      mois: [
        { mois: 'Septembre', ventes: 206.85, frais: 6.31, remboursements: 89.95, depots: 100, net: 13.50 },
      ],
      nbDepots: 1, peutModifier: false,
    },
  },

  // ── L'ENCAN EN DIRECT (2026-10-20) : un encan en cours, deux offres, une file, une vente de la séance.
  'encan.js': {
    'encan:etat': {
      phase: 'encours', essai: true, reglages: { depart: 15, duree: 30, ajout: 15, hausse: 1, relanceSous: 2, relanceA: 15, delaiGagne: 900 },
      article: { id: 'p1:M-Noir', produitId: 'p1', nom: 'Bottes chelsea', variante: 'Crème · 39' }, prix: 42, meneur: '@julie.mtl', prochaine: 43,
      restantMs: 12000, dureeMs: 30000, offres: [{ pseudo: '@julie.mtl', montant: 42, t: 1 }, { pseudo: '@sophie_b', montant: 40, t: 0 }],
      nbOffres: 2, relances: 0, journal: [{ pseudo: '@julie.mtl', texte: '42', verdict: 'retenue', t: 1760990000000, offre: 'o1' }, { pseudo: '@troll_88', texte: '999', verdict: 'annulee', t: 1760989990000, offre: 'o0' }, { pseudo: '@marie.g', texte: 'trop beau', verdict: 'pas_offre', t: 1760989980000 }], bloques: ['@troll_88'],
      gagnant: null, file: [{ cle: 'f1', nom: 'Gilet bleu', variante: 'L' }], nbFile: 1,
      attentes: [{ cle: 'a1', article: { nom: 'Jupe plissée' }, pseudo: '@ana_lav', montant: 18, restantMs: 600000 }],
      historique: [{ article: { nom: 'Jupe plissée' }, gagnant: { pseudo: '@ana_lav', montant: 18 }, issue: 'vendu', le: 0 }],
    },
    'caisse:chercher': { ok: true, sku: null, articles: [{ id: 'p1', nom: 'Bottes chelsea', code: 'BOT-1', variantes: [{ cle: '39-Creme', taille: '39', couleur: 'Crème', quantite: 1 }] }] },
  },
  'encan-ecran.js': [
    { nom: 'en cours', id: '', reponses: { 'encan:etat': {
      phase: 'encours', essai: true, reglages: { depart: 15, duree: 30, ajout: 15, hausse: 1, relanceSous: 2, relanceA: 15, delaiGagne: 900 },
      article: { id: 'p1:M-Noir', produitId: 'p1', nom: 'Bottes chelsea', variante: 'Crème · 39' }, prix: 42, meneur: '@julie.mtl', prochaine: 43,
      restantMs: 12000, dureeMs: 30000, offres: [{ pseudo: '@julie.mtl', montant: 42, t: 1 }, { pseudo: '@sophie_b', montant: 40, t: 0 }],
      nbOffres: 2, relances: 0, journal: [{ pseudo: '@julie.mtl', texte: '42', verdict: 'retenue', t: 1760990000000, offre: 'o1' }, { pseudo: '@troll_88', texte: '999', verdict: 'annulee', t: 1760989990000, offre: 'o0' }, { pseudo: '@marie.g', texte: 'trop beau', verdict: 'pas_offre', t: 1760989980000 }], bloques: ['@troll_88'],
      gagnant: null, file: [{ cle: 'f1', nom: 'Gilet bleu', variante: 'L' }], nbFile: 1,
      attentes: [{ cle: 'a1', article: { nom: 'Jupe plissée' }, pseudo: '@ana_lav', montant: 18, restantMs: 600000 }],
      historique: [{ article: { nom: 'Jupe plissée' }, gagnant: { pseudo: '@ana_lav', montant: 18 }, issue: 'vendu', le: 0 }],
    } } },
    { nom: 'page de garde', id: '', reponses: { 'encan:etat': { phase: 'garde', essai: false, reglages: { depart: 15, duree: 30, ajout: 15, hausse: 1, relanceSous: 2, relanceA: 15, delaiGagne: 900 }, article: null, offres: [], nbOffres: 0 } } },
    { nom: 'adjugé', id: '', reponses: { 'encan:etat': Object.assign({}, {
      phase: 'encours', essai: true, reglages: { depart: 15, duree: 30, ajout: 15, hausse: 1, relanceSous: 2, relanceA: 15, delaiGagne: 900 },
      article: { id: 'p1:M-Noir', produitId: 'p1', nom: 'Bottes chelsea', variante: 'Crème · 39' }, prix: 42, meneur: '@julie.mtl', prochaine: 43,
      restantMs: 12000, dureeMs: 30000, offres: [{ pseudo: '@julie.mtl', montant: 42, t: 1 }, { pseudo: '@sophie_b', montant: 40, t: 0 }],
      nbOffres: 2, relances: 0, journal: [{ pseudo: '@julie.mtl', texte: '42', verdict: 'retenue', t: 1760990000000, offre: 'o1' }, { pseudo: '@troll_88', texte: '999', verdict: 'annulee', t: 1760989990000, offre: 'o0' }, { pseudo: '@marie.g', texte: 'trop beau', verdict: 'pas_offre', t: 1760989980000 }], bloques: ['@troll_88'],
      gagnant: null, file: [{ cle: 'f1', nom: 'Gilet bleu', variante: 'L' }], nbFile: 1,
      attentes: [{ cle: 'a1', article: { nom: 'Jupe plissée' }, pseudo: '@ana_lav', montant: 18, restantMs: 600000 }],
      historique: [{ article: { nom: 'Jupe plissée' }, gagnant: { pseudo: '@ana_lav', montant: 18 }, issue: 'vendu', le: 0 }],
    }, { phase: 'adjuge', gagnant: { pseudo: '@julie.mtl', montant: 42, le: 0, limite: 900000, restantMs: 899000 } }) } },
  ],

  'affichage.js': {
    'caisse:etat': {
      ok: true,
      marque: { nom: 'SANDRIZA', logo: '' },
      lignes: [
        { nom: 'Robe cintrée', taille: 'M', couleur: 'Noir', qte: 2, prix: 89.95, total: 179.9 },
      ],
      sousTotal: 179.9, tps: 9, tvq: 17.95, total: 206.85, remise: 0,
    },
  },

  // ── VENTE AU COMPTOIR ─────────────────────────────────────────────────────
  // ⚠ LE SEUL ÉCRAN QUI ENCAISSE DE L'ARGENT : son jeu d'essai est donc le plus
  // important du lot. Deux cas, parce qu'ils ne traversent pas le même code — un
  // rôle qui peut vendre, et un rôle en lecture seule qui doit voir l'écran
  // désarmé plutôt qu'un bouton qui ne répond pas.
  'caisse.js': [
    /* ⚠ LES RABAIS DU COMPTOIR (2026-10-04) : l'éditeur de rabais d'un article et
       les totaux à deux rabais n'existent qu'APRÈS des clics. Le mode « rabais »
       pose une vente témoin inerte — un article à −25 % (petit défaut), un autre
       au prix courant, 10 % sur la vente — et ouvre l'éditeur. */
    {
      nom: 'rabais au comptoir',
      id: 'rabais',
      reponses: {
        'caisse:contexte': {
          ok: true,
          provinces: ['QC', 'ON', 'BC', 'AB', 'MB', 'SK', 'NS', 'NB', 'NL', 'PE', 'NT', 'NU', 'YT'],
          paiements: [
            { cle: 'terminal', libelle: 'Terminal Square (reçu)' },
            { cle: 'comptant', libelle: 'Comptant (reçu)' },
            { cle: 'lien', libelle: 'Lien de paiement (téléphone)' },
          ],
          remises: [
            { cle: 'courriel', libelle: '✉ Envoyer par courriel' },
            { cle: 'impression', libelle: '🖨 Imprimer seulement' },
            { cle: 'aucun', libelle: 'Ne rien faire' },
          ],
          peutVendre: true,
          par: 'Brigitte Brousseau',
        },
        'caisse:totaux': { ok: true, sousTotalBrut: 307.95, rabaisArticles: 32.49, sousTotal: 275.46,
          rabais: 27.55, rabaisType: 'pct', rabaisValeur: 10, livraison: 0,
          lignes: [{ prixOriginal: 129.95, prix: 97.46, pct: 25 }, { prixOriginal: 89, prix: 89, pct: 0 }],
          taxes: [{ nom: 'TPS', taux: 0.05, montant: 12.40 }, { nom: 'TVQ', taux: 0.09975, montant: 24.73 }],
          total: 285.04 },
        'caisse:diffuser': { ok: true },
        'caisse:affichage': { ok: true },
        'session:activite': { ok: true },
        identite: IDENTITE,
      },
    },
    {
      nom: 'caissier',
      id: '',
      reponses: {
        'caisse:contexte': {
          ok: true,
          provinces: ['QC', 'ON', 'BC', 'AB', 'MB', 'SK', 'NS', 'NB', 'NL', 'PE', 'NT', 'NU', 'YT'],
          paiements: [
            { cle: 'terminal', libelle: 'Terminal Square (reçu)' },
            { cle: 'comptant', libelle: 'Comptant (reçu)' },
            { cle: 'lien', libelle: 'Lien de paiement (téléphone)' },
          ],
          remises: [
            { cle: 'courriel', libelle: '✉ Envoyer par courriel' },
            { cle: 'impression', libelle: '🖨 Imprimer seulement' },
            { cle: 'aucun', libelle: 'Ne rien faire' },
          ],
          peutVendre: true,
          par: 'Brigitte Brousseau',
        },
        'caisse:chercher': {
          ok: true, sku: null,
          articles: [
            { id: 'p_0001', nom: 'Robe cintrée', code: 'ROB-0001', variantes: [
              { cle: 'M-Noir', taille: 'M', couleur: 'Noir', quantite: 4 },
              // Une variante ÉPUISÉE : le bouton doit être grisé, pas absent.
              { cle: 'G-Noir', taille: 'G', couleur: 'Noir', quantite: 0 },
            ] },
            // Un article SANS variante : la fenêtre doit le dire au lieu de laisser un vide.
            { id: 'p_0003', nom: 'Foulard de laine', code: 'ACC-0012', variantes: [] },
          ],
        },
        'caisse:article': { ok: true, ligne: { productId: 'p_0001', name: 'Robe cintrée',
          sku: 'ROB-0001-M-NOI', size: 'M', color: 'Noir', price: 129.95, quantity: 1 } },
        'caisse:totaux': { ok: true, sousTotalBrut: 129.95, rabaisArticles: 0, sousTotal: 129.95,
          rabais: 0, rabaisType: 'montant', rabaisValeur: 0, livraison: 0,
          lignes: [{ prixOriginal: 129.95, prix: 129.95, pct: 0 }],
          taxes: [{ nom: 'TPS', taux: 0.05, montant: 6.5 }, { nom: 'TVQ', taux: 0.09975, montant: 12.96 }],
          total: 149.41 },
        'caisse:client': { ok: true, exact: null, trouves: [
          { id: 'u_0001', nom: 'Marie Tremblay', courriel: 'marie@example.com', tel: '418 555-0142',
            province: 'QC', commandes: 3 },
          { id: 'u_0002', nom: 'Marie-Ève Gagnon', courriel: 'meve.gagnon@example.com', tel: '514 555-0199',
            province: 'QC', commandes: 1 },
          { id: 'u_0003', nom: 'Marielle Côté', courriel: '', tel: '819 555-0107', province: 'ON', commandes: 0 },
        ] },
        'caisse:vendre': { ok: true, numero: 'SZ-100250', commandeId: 'ord_0003',
          factureId: 'inv_0003', total: 149.41, stockOk: true, nuageOk: true,
          compteNeuf: false, envoiCourriel: true, enAttente: false, lien: null, avis: [] },
        /* LA CAISSE HORS LIGNE (2026-11-22) : le bandeau, dans son état le plus chargé — hors ligne, deux ventes
           en attente, une refusée avec son motif — pour que les bancs de rendu le mesurent. */
        'caisse:file': { ok: true, enLigne: false, attente: 2, refusees: 1, ventes: [
          { numero: 'C-0002-14520', total: 149.41, creeLe: '2026-11-22T14:05:00Z', client: 'Marie Tremblay', refus: '', erreur: 'Failed to fetch', essais: 2, renum: [] },
          { numero: 'C-0002-14498', total: 89.0, creeLe: '2026-11-22T13:51:00Z', client: 'Julie Roy', refus: 'Votre rôle ne permet pas cette écriture.', erreur: 'droit_insuffisant', essais: 1, renum: [] },
        ] },
        // L afficheur : la fenetre diffuse son panier a chaque changement.
        'caisse:diffuser': { ok: true },
        'caisse:affichage': { ok: true },
        'session:activite': { ok: true },
        identite: IDENTITE,
      },
    },
    /* ⚠⚠ LE COMPTE RENDU DE VENTE, PAIEMENT EN ATTENTE. Ce voile n existe qu APRES
       un clic sur << Encaisser >>, et le banc ne clique pas. Or c est l ecran ou
       l on lit le lien de paiement et ou vit le bouton << Verifier le paiement >>
       (porte en 3.54.0, avant le retrait de l ecran web) : de l ARGENT deja
       encaisse chez Square qu on vient reconcilier. Sans ce cas, il serait reste
       hors de tout controle. Le mode << attente >> pose un compte rendu temoin
       inerte : aucun appel, aucune vente. */
    {
      nom: 'compte rendu — paiement en attente',
      id: 'attente',
      reponses: {
        /* ⚠ LE MEME contexte que le cas << caissier >> — la FORME REELLE. Un jeu
           allege m avait paru suffisant : la fenetre est morte sur un .map, parce
           que << paiements >> et << remises >> n y etaient pas. Le banc l a dit en
           deux secondes. Un jeu d essai qui ne ressemble pas a la vraie reponse
           n eprouve rien. */
        'caisse:contexte': {
          ok: true,
          provinces: ['QC', 'ON', 'BC', 'AB', 'MB', 'SK', 'NS', 'NB', 'NL', 'PE', 'NT', 'NU', 'YT'],
          paiements: [
            { cle: 'terminal', libelle: 'Terminal Square (reçu)' },
            { cle: 'comptant', libelle: 'Comptant (reçu)' },
            { cle: 'lien', libelle: 'Lien de paiement (téléphone)' },
          ],
          remises: [
            { cle: 'courriel', libelle: '✉ Envoyer par courriel' },
            { cle: 'impression', libelle: '🖨 Imprimer seulement' },
            { cle: 'aucun', libelle: 'Ne rien faire' },
          ],
          peutVendre: true,
          par: 'Brigitte Brousseau',
        },
        'caisse:verifierPaiement': { ok: true, etat: 'attente' },
        'caisse:diffuser': { ok: true },
        'session:activite': { ok: true },
        identite: IDENTITE,
      },
    },
    {
      nom: 'lecture seule',
      id: '',
      reponses: {
        'caisse:contexte': {
          ok: true,
          provinces: ['QC', 'ON'],
          paiements: [{ cle: 'comptant', libelle: 'Comptant (reçu)' }],
          remises: [{ cle: 'aucun', libelle: 'Ne rien faire' }],
          // ⚠ Le droit de VOIR sans le droit de VENDRE existe réellement : la
          // fenêtre doit désarmer son bouton et le dire, pas laisser croire.
          peutVendre: false,
          par: 'Stagiaire',
        },
        'caisse:chercher': { ok: true, sku: null, articles: [] },
        'caisse:totaux': { ok: true, sousTotal: 0, rabais: 0, livraison: 0, taxes: [], total: 0 },
        'caisse:client': { ok: true, exact: null, trouves: [] },
        // L afficheur : la fenetre diffuse son panier a chaque changement.
        'caisse:diffuser': { ok: true },
        'caisse:affichage': { ok: true },
        'session:activite': { ok: true },
        identite: IDENTITE,
      },
    },
  ],

  // ── FOURNISSEUR ───────────────────────────────────────────────────────────
  // Forme de la fiche = celle qu'écrit `fournisseurEnregistrer`, donc celle que
  // `DB.getSupplierById` rend. L'adresse est un SOUS-OBJET : la mettre à plat
  // ferait lire `undefined.street` et la fenêtre mourrait — exactement le défaut
  // que cet outil existe pour attraper.
  'fournisseur.js': [
    {
      nom: 'création',
      id: '',
      reponses: {
        'fournisseur:contexte': {
          ok: true,
          categories: [
            { cle: 'robes', libelle: 'Robes' },
            { cle: 'hauts', libelle: 'Hauts' },
            { cle: 'chaussures', libelle: 'Chaussures' },
          ],
          delais: ['1-3 jours', '4-7 jours', '1-2 semaines', '2-4 semaines', '1-2 mois', '2 mois et plus'],
          provinces: ['QC', 'ON', 'NB', 'NS', 'PE', 'NL', 'MB', 'SK', 'AB', 'BC', 'YT', 'NT', 'NU'],
          peutAjouter: true, peutModifier: true,
          familles: [{ cle: 'vetements', libelle: 'Vêtements' }, { cle: 'accessoires', libelle: 'Accessoires' }, { cle: 'chaussures', libelle: 'Chaussures' }, { cle: 'mixte', libelle: 'Vêtements et accessoires' }],
          majorationDefaut: 2,
        },
        // Aucun identifiant : le site rend une fiche NULLE, pas une erreur.
        'fournisseur:lire': { ok: true, fiche: null },
        'brouillon:lire': RIEN_A_REPRENDRE,
        'fournisseur:enregistrer': { ok: true, modifie: false },
        'verrou:prendre': VERROU,
        identite: IDENTITE,
      },
    },
    {
      nom: 'modification',
      id: 'sup_0001',
      reponses: {
        'fournisseur:contexte': {
          ok: true,
          categories: [
            { cle: 'robes', libelle: 'Robes' },
            { cle: 'hauts', libelle: 'Hauts' },
            { cle: 'chaussures', libelle: 'Chaussures' },
          ],
          delais: ['1-3 jours', '4-7 jours', '1-2 semaines', '2-4 semaines', '1-2 mois', '2 mois et plus'],
          provinces: ['QC', 'ON', 'NB', 'NS', 'PE', 'NL', 'MB', 'SK', 'AB', 'BC', 'YT', 'NT', 'NU'],
          peutAjouter: true, peutModifier: true,
          familles: [{ cle: 'vetements', libelle: 'Vêtements' }, { cle: 'accessoires', libelle: 'Accessoires' }, { cle: 'chaussures', libelle: 'Chaussures' }, { cle: 'mixte', libelle: 'Vêtements et accessoires' }],
          majorationDefaut: 2,
        },
        'fournisseur:lire': {
          ok: true,
          fiche: {
            id: 'sup_0001',
            name: 'Atelier Rivière',
            contactName: 'Louise Gagné',
            email: 'louise@atelier-riviere.ca',
            phone: '418 555-0142',
            website: 'https://atelier-riviere.ca',
            address: { street: '221 rue Saint-Joseph Est', city: 'Québec', province: 'QC', postalCode: 'G1K 3B1' },
            categories: ['robes', 'hauts'],
            leadTime: '1-2 semaines',
            notes: 'Livre le mardi. Minimum de 6 pièces par modèle.',
            active: true,
            importSite: 'https://atelier-riviere.ca', importType: 'vetements', importRecherche: '', importMajoration: 2.2,
          },
        },
        'fournisseur:enregistrer': { ok: true, modifie: true },
        'verrou:prendre': VERROU,
        identite: IDENTITE,
      },
    },
    /* ⚠ LE CAS « reprise d’une saisie en cours » DE CETTE FENÊTRE NE VIT PLUS
       ICI : il est DÉRIVÉ, en bas de ce fichier, dans la table `CAS_REPRISE`.
       Il y a été déplacé le 2026-09-13, avec sept autres — voir le long
       commentaire de cette table pour la raison, qui en vaut la peine. */
  ],

  // ── COLLECTION ────────────────────────────────────────────────────────────
  'collection.js': [
    {
      nom: 'création',
      id: '',
      reponses: {
        'collection:contexte': {
          ok: true,
          produits: [
            { id: 'p_0001', nom: 'Robe cintrée', categorie: 'robes' },
            { id: 'p_0002', nom: 'Chemisier de soie', categorie: 'hauts' },
          ],
          // ⚠ LA PREMIÈRE SAISON EST UNE CHAÎNE VIDE, et c'est voulu côté site
          // (« aucune saison »). Un jeu d'essai qui l'omettrait ne dirait pas si
          // la fenêtre sait dessiner ce choix-là.
          saisons: ['', 'Printemps', 'Été', 'Automne', 'Hiver'],
          annees: [2025, 2026, 2027, 2028],
          anneeParDefaut: 2026,
          peutAjouter: true, peutModifier: true,
        },
        'collection:lire': { ok: true, fiche: null },
        'collection:decrire': { ok: true, texte: 'Une collection lumineuse, pensée pour les journées qui s’allongent.' },
        'collection:enregistrer': { ok: true, modifie: false },
        'verrou:prendre': VERROU,
        identite: IDENTITE,
      },
    },
    {
      nom: 'modification',
      id: 'col_0001',
      reponses: {
        'collection:contexte': {
          ok: true,
          produits: [
            { id: 'p_0001', nom: 'Robe cintrée', categorie: 'robes' },
            { id: 'p_0002', nom: 'Chemisier de soie', categorie: 'hauts' },
          ],
          saisons: ['', 'Printemps', 'Été', 'Automne', 'Hiver'],
          annees: [2025, 2026, 2027, 2028],
          anneeParDefaut: 2026,
          peutAjouter: true, peutModifier: true,
        },
        'collection:lire': {
          ok: true,
          fiche: {
            id: 'col_0001',
            name: 'Printemps 2026',
            description: 'Des coupes fluides et des teintes claires.',
            season: 'Printemps',
            year: 2026,
            active: true,
            coverImage: IMAGE,
            productIds: ['p_0001'],
            // (8.29.0) Un lancement programmé : la fenêtre doit relire la case, l'heure, l'accès anticipé et les textes.
            lancement: { actif: true, le: '2026-12-01T15:00:00.000Z', anticipe: true, texte: 'La collection des fêtes arrive.', texteEN: 'The holiday collection is coming.' },
          },
        },
        'collection:decrire': { ok: true, texte: 'Des coupes fluides et des teintes claires.' },
        'collection:enregistrer': { ok: true, modifie: true },
        'verrou:prendre': VERROU,
        identite: IDENTITE,
      },
    },
  ],

  // ── COMMANDE (préparation d'un colis) ─────────────────────────────────────
  // ⚠ CETTE FENÊTRE N'A PAS DE CAS << CRÉATION >> : on ne crée pas une commande
  // depuis un écran d'entrepôt, on en prépare une qui existe. Le site répond
  // « introuvable » sans identifiant — donc le cas sans identifiant est un cas de
  // REFUS, qu'on éprouve aussi : c'est le chemin qu'on prend quand une commande a
  // été supprimée entre la liste et l'ouverture de la fenêtre.
  'commande.js': [
    {
      nom: 'à préparer',
      /* ⚠ ON EXIGE LA NOTE DE POIDS : c’est elle qui prouve que le panneau
         d’expédition s’est vraiment rempli. Sans ça, `expedition:lire` pourrait
         redevenir muet et le cas resterait vert — la fenêtre dessine de toute
         façon le reste de la commande. */
      exige: ['estimation à 300 g par article'],
      id: 'ord_0001',
      reponses: {
        'commande:contexte': {
          ok: true,
          transporteurs: [
            { cle: 'postes-canada', nom: 'Postes Canada', pret: true },
            // ⚠ NON PRET : la liste doit le dire, et l'achat rester DESARME.
            // Avant, il s'offrait comme les autres et l'on ne l'apprenait qu'au
            // moment de payer, le colis deja prepare.
            { cle: 'fedex', nom: 'FedEx', pret: false },
          ],
          peutPreparer: true, peutExpedier: true,
        },
        // (2026-11-22) Le score de risque : une bande « élevé » avec trois raisons, pour éprouver contraste et débordement.
        'commande:risque': { ok: true, risque: { score: 65, niveau: 'eleve', final: true, verifie: null, raisons: [
          { code: 'sq_modere', points: 25, fr: 'Square juge ce paiement à risque modéré', en: 'Square rates this payment as moderate risk' },
          { code: 'pays_fact', points: 15, fr: 'Facturation dans un autre pays que la livraison', en: 'Billing country differs from shipping' },
          { code: 'reexpedition', points: 20, fr: 'Adresse d’un service de réexpédition', en: 'Freight forwarder address' },
          { code: 'nom_courriel', points: 5, fr: 'Nom de livraison très différent du titulaire du compte', en: 'Shipping name very different from the account holder' } ] } },
        'commande:lire': {
          ok: true,
          numero: 'SZ-100248',
          // ⚠ Statut REEL du site (ORDER_STATUS) — le jeu portait « processing »,
          // qui n existe pas : un jeu qui ne ressemble pas a la vraie reponse
          // eprouve une fenetre qui n existe pas.
          statut: 'confirmed',
          dejaPret: false,
          suivi: '',
          transporteur: '',
          client: 'Marie Tremblay',
          adresse: '221 rue Saint-Joseph Est, Québec, QC, G1K 3B1',
          articles: [
            { rang: 0, cle: 'p_0001|M|Noir', nom: 'Robe cintrée', sku: 'ROB-0001', taille: 'M', couleur: 'Noir', quantite: 2 },
            { rang: 1, cle: 'p_0002|P|Ivoire', nom: 'Chemisier de soie', sku: 'HAU-0007', taille: 'P', couleur: 'Ivoire', quantite: 1 },
          ],
          nbColis: 3,
        },
        /* ⚠⚠ SANS CES DEUX-CI, TOUT LE PANNEAU D’EXPÉDITION SE DESSINAIT VIDE.
           `chargerExpedition()` part AU CHARGEMENT (après le verrou) ; sans
           réponse prévue le faux pont rend `{ ok:true }`, donc `EXP` restait nul,
           la liste des services vide, le champ de poids vide — et surtout LES
           DEUX NOTES DE POIDS n’étaient jamais écrites. L’une d’elles pose sa
           couleur EN DUR (#f0c987 sur l’estimation, #86e5a8 sur le calcul) : deux
           couleurs qu’aucun relevé de contraste n’avait pu voir.
           ⚠ Forme relevée dans `Admin.CARRIERS_PONT()` (admin.js) et
           `expeditionLire` (pont.js) — pas inventée ici. */
        'expedition:contexte': {
          ok: true, peutExpedier: true, dernier: 'postes-canada',
          transporteurs: [
            { cle: 'postes-canada', nom: 'Postes Canada', pret: true, services: [
              { cle: 'DOM.EP', libelle: '⚡ Colis accéléré (DOM.EP)' },
              { cle: 'DOM.RP', libelle: '📦 Colis régulier (DOM.RP)' },
              { cle: 'DOM.XP', libelle: '🚀 Xpresspost (DOM.XP)' },
            ] },
            /* ⚠ UN TRANSPORTEUR QUI A DES SERVICES MAIS N’EST PAS PRÊT : c’est la
               distinction que la fenêtre fait elle-même (« avoir des services
               n’est pas être prêt »), et sans ce cas elle n’est jamais jouée. */
            { cle: 'fedex', nom: 'FedEx', pret: false, services: [
              { cle: 'FEDEX_GROUND', libelle: '📦 FedEx Ground' },
            ] },
            { cle: 'purolator', nom: 'Purolator', pret: false, services: [] },
          ],
        },
        'expedition:lire': {
          ok: true,
          commande: { id: 'ord_1042', numero: '1042', statut: 'paid',
            transporteur: '', suivi: '',
            etiquetteLe: '',
            aUneEtiquette: false, articles: 3 },
          destinataire: { nom: 'Marie Tremblay', rue: '88 avenue Cartier',
            ville: 'Québec', province: 'QC', codePostal: 'G1R 2R7', pays: 'CA',
            tel: '418 555-0110' },
          poids: { calcule: 0.9, estime: true, remboursements: 0 },
        },
        'commande:bon': { ok: true },
        'commande:etiquette': { ok: true, suivi: '1Z999AA10123456784', transporteur: 'postes-canada' },
        'commande:prete': { ok: true },
        'commande:expedier': { ok: true },
        'verrou:prendre': VERROU,
        identite: IDENTITE,
      },
    },
    {
      nom: 'déjà prête, avec suivi',
      /* ⚠ ON EXIGE LA NOTE DE POIDS : c’est elle qui prouve que le panneau
         d’expédition s’est vraiment rempli. Sans ça, `expedition:lire` pourrait
         redevenir muet et le cas resterait vert — la fenêtre dessine de toute
         façon le reste de la commande. */
      exige: ['Poids calculé depuis les articles'],
      id: 'ord_0002',
      reponses: {
        'commande:contexte': {
          ok: true,
          transporteurs: [{ cle: 'postes-canada', nom: 'Postes Canada' }],
          // Droit de préparer SANS droit d'expédier : la fenêtre doit dessiner
          // l'un et refuser l'autre. Deux booléens toujours vrais n'éprouvent rien.
          peutPreparer: true, peutExpedier: false,
        },
        'commande:lire': {
          ok: true,
          numero: 'SZ-100249',
          // ⚠ « verification » : la fenetre doit arriver DIRECTEMENT a l etape 2,
          // SANS reposer la question du bon — la branche corrigee le 2026-08-07.
          statut: 'verification',
          dejaPret: true,
          suivi: '1Z999AA10123456784',
          transporteur: 'postes-canada',
          // La vraie forme depuis le 2026-08-08 : etiquette deja facturee,
          // priorite et notes — l'entete doit les dessiner au chargement.
          aUneEtiquette: true,
          prioritaire: true,
          notes: 'Fragile : verre souffle.',
          client: 'Josée Lafleur',
          adresse: '9 avenue des Érables, Lévis, QC, G6V 2R1',
          articles: [
            { rang: 0, cle: 'p_0003||', nom: 'Foulard de laine', sku: 'ACC-0012', taille: '', couleur: '', quantite: 1 },
          ],
          nbColis: 1,
        },
        /* ⚠⚠ SANS CES DEUX-CI, TOUT LE PANNEAU D’EXPÉDITION SE DESSINAIT VIDE.
           `chargerExpedition()` part AU CHARGEMENT (après le verrou) ; sans
           réponse prévue le faux pont rend `{ ok:true }`, donc `EXP` restait nul,
           la liste des services vide, le champ de poids vide — et surtout LES
           DEUX NOTES DE POIDS n’étaient jamais écrites. L’une d’elles pose sa
           couleur EN DUR (#f0c987 sur l’estimation, #86e5a8 sur le calcul) : deux
           couleurs qu’aucun relevé de contraste n’avait pu voir.
           ⚠ Forme relevée dans `Admin.CARRIERS_PONT()` (admin.js) et
           `expeditionLire` (pont.js) — pas inventée ici. */
        'expedition:contexte': {
          ok: true, peutExpedier: true, dernier: 'postes-canada',
          transporteurs: [
            { cle: 'postes-canada', nom: 'Postes Canada', pret: true, services: [
              { cle: 'DOM.EP', libelle: '⚡ Colis accéléré (DOM.EP)' },
              { cle: 'DOM.RP', libelle: '📦 Colis régulier (DOM.RP)' },
              { cle: 'DOM.XP', libelle: '🚀 Xpresspost (DOM.XP)' },
            ] },
            /* ⚠ UN TRANSPORTEUR QUI A DES SERVICES MAIS N’EST PAS PRÊT : c’est la
               distinction que la fenêtre fait elle-même (« avoir des services
               n’est pas être prêt »), et sans ce cas elle n’est jamais jouée. */
            { cle: 'fedex', nom: 'FedEx', pret: false, services: [
              { cle: 'FEDEX_GROUND', libelle: '📦 FedEx Ground' },
            ] },
            { cle: 'purolator', nom: 'Purolator', pret: false, services: [] },
          ],
        },
        'expedition:lire': {
          ok: true,
          commande: { id: 'ord_1042', numero: '1042', statut: 'shipped',
            transporteur: 'postes-canada', suivi: '1234567890123456',
            etiquetteLe: '2026-09-11T14:22:00.000Z',
            aUneEtiquette: true, articles: 3 },
          destinataire: { nom: 'Marie Tremblay', rue: '88 avenue Cartier',
            ville: 'Québec', province: 'QC', codePostal: 'G1R 2R7', pays: 'CA',
            tel: '418 555-0110' },
          poids: { calcule: 1.24, estime: false, remboursements: 1 },
        },
        'commande:bon': { ok: true },
        'commande:etiquette': { ok: true, suivi: '1Z999AA10123456784', transporteur: 'postes-canada' },
        'commande:prete': { ok: true },
        'commande:expedier': { ok: true },
        'verrou:prendre': VERROU,
        identite: IDENTITE,
      },
    },
    {
      nom: 'commande introuvable',
      id: 'ord_disparue',
      reponses: {
        'commande:contexte': {
          ok: true,
          transporteurs: [{ cle: 'postes-canada', nom: 'Postes Canada' }],
          peutPreparer: true, peutExpedier: true,
        },
        'commande:lire': { ok: false, motif: 'introuvable' },
        'verrou:prendre': VERROU,
        identite: IDENTITE,
      },
    },
  ],

  // ── TABLEAU DE BORD ────────────────────────────────────────────────────────
  'tableau.js': [
    {
      // Donnees pleines : chaque tuile a de quoi dessiner, l'avis de taux est
      // present, et les deux listes recentes ont plus d'une page.
      nom: 'journée chargée, taux de secours',
      id: '',
      reponses: {
        /* Le mode exclusif AU REPOS : le bouton paraît, le panneau reste replié.
           C est l état de tous les jours, et celui que voit un poste ordinaire. */
        'maintenance:etat': { ok: true, actif: false, debut: '', fin: '', message: '',
          moi: false, dureeMaxJ: 30, nipMin: 6, nipMax: 12, phrase: '' },
        // (2026-11-22) « À faire aujourd'hui » : un point de chaque ton, pour que les bancs de rendu mesurent la bande.
        'tableau:attention': { ok: true, points: [
          { cle: 'retard', n: 2, cible: 'orders', ton: 'r' }, { cle: 'donnees', n: 3, cible: 'fiabilite', ton: 'r' },
          { cle: 'reassort', n: 4, cible: 'bons-commande', ton: 'a' }, { cle: 'vocaux', n: 1, cible: 'config-telephonie', ton: 'a' },
          { cle: 'brouillons', n: 2, cible: 'bons-commande', ton: '' }, { cle: 'demarque', n: 7, cible: 'demarque', ton: '', montant: 1240 } ] },
        'tableau:lire': {
          ok: true,
          annee: 'all',
          annees: [2026, 2025],
          cfgTuiles: { revenue: false },
          peutPreparer: true, peutRetours: true,
          // Le tableau de bord en direct (2026-10-12) : la forme réelle de Admin._tableauVivant.
          vivant: {
            periode: 'jour', etapes: { confirmer: 4, preparer: 7, expedier: 3, livraison: 5 },
            parcours: { recues: 9, preparation: 4, parties: 6, total: 19 }, delaiMoyenH: 3.7,
            courbe: { mode: 'heure', etiquettes: Array.from({ length: 24 }, (_, i) => i),
              actuel: [0,0,0,0,0,0,1,1,2,3,4,3,5,3,1,0,0,0,0,0,0,0,0,0], precedent: [0,0,0,0,0,0,0,1,1,2,3,2,3,2,2,1,1,2,1,1,0,0,0,0], courant: 14 },
            kpi: { commandes: 23, ventes: 2846.4, panier: 123.76, ecartCommandes: 28, ecartVentes: 19, ecartPanier: -3 },
            fil: [
              { oid: 'o251', numero: 'SZ-100251', date: '2026-10-12T14:20:00Z', client: 'Marie-Josée Lafleur-Bélanger-Desrochers-Vaillancourt Tremblay', total: 2345.45, statut: 'pending', statutLibelle: 'En attente', prioritaire: true, comptoir: false, article: { nom: 'Robe ZENXAS', qte: 1, image: 'https://exemple.invalid/zenxas.webp' }, autres: 2 },
              { oid: 'o249', numero: 'SZ-100249', date: '2026-10-12T13:50:00Z', client: 'Marc Dubé', total: 89.95, statut: 'confirmed', statutLibelle: 'Confirmée', prioritaire: false, comptoir: false, article: { nom: 'Pantalon Yaolin', qte: 1, image: '' }, autres: 0 },
              { oid: 'o242', numero: 'SZ-100242', date: '2026-10-12T11:00:00Z', client: 'Anne Roy', total: 145.0, statut: 'shipped', statutLibelle: 'En livraison', prioritaire: false, comptoir: false, article: { nom: 'Chemise Walla', qte: 2, image: '' }, autres: 0 },
              { oid: 'o238', numero: 'SZ-100238', date: '2026-10-11T16:00:00Z', client: 'Luc Simard', total: 45.0, statut: 'delivered', statutLibelle: 'Livrée', prioritaire: false, comptoir: true, article: { nom: 'T-shirt Franklin', qte: 1, image: '' }, autres: 0 },
              { oid: 'o236', numero: 'SZ-100236', date: '2026-10-11T10:00:00Z', client: 'Émilie Gagnon', total: 80.0, statut: 'delivered', statutLibelle: 'Livrée', prioritaire: false, comptoir: false, article: { nom: 'gilet bleu', qte: 1, image: '' }, autres: 0 }
            ],
            top: Array.from({ length: 40 }, (_, i) => ({ id: 'p' + i, nom: ['T-shirt Franklin', 'Robe ZENXAS', 'Pantalon Yaolin', 'Chemise Walla', 'gilet bleu'][i % 5] + (i > 4 ? ' ' + i : ''), qte: 40 - i, ventes: (40 - i) * 49.5, image: '' })),
            canaux: [ { cle: 'enligne', nom: 'Boutique en ligne', statuts: { pending: 4, confirmed: 18, preparing: 7, shipped: 31, delivered: 112 }, total: 172 },
                      { cle: 'comptoir', nom: 'Vente au comptoir', statuts: { pending: 0, confirmed: 0, preparing: 0, shipped: 0, delivered: 46 }, total: 46 } ],
            inventaire: { enMain: 138, aCommander: 11, ruptures: 1, valeur: 9845, sansCout: 1 },
            produits: { enVente: 5, variantes: 18, enStock: 15, ruptures: 1, aCommander: 11 },
            retours: { comptes: { nouveaux: 2, approuves: 1, transit: 1, recus: 1, analyse: 0, expirent: 1 }, liste: [
              { id: 'ret_1', commande: 'SZ-100231', client: 'Julie Côté', statut: 'pending', statutLibelle: 'En attente', motif: 'Taille trop petite', date: '2026-10-12T13:10:00Z', maj: '2026-10-12T13:10:00Z', articles: 1, valeur: 89.95, expireBientot: false },
              { id: 'ret_2', commande: 'SZ-100219', client: 'Nadia Bouchard', statut: 'received', statutLibelle: 'Reçu', motif: 'Couleur différente de la photo', date: '2026-10-10T09:00:00Z', maj: '2026-10-12T10:40:00Z', articles: 2, valeur: 214.9, expireBientot: false },
              { id: 'ret_3', commande: 'SZ-100207', client: 'Marie Tremblay', statut: 'approved', statutLibelle: 'Approuvée', motif: 'Ne me va pas', date: '2026-10-05T15:00:00Z', maj: '2026-10-09T11:00:00Z', articles: 1, valeur: 125, expireBientot: true, expireLe: '2026-10-14' },
              { id: 'ret_4', commande: 'SZ-100198', client: 'Annie Lavoie', statut: 'in_transit', statutLibelle: 'En transit', motif: 'Défaut de couture', date: '2026-10-03T12:00:00Z', maj: '2026-10-08T08:00:00Z', articles: 1, valeur: 196, expireBientot: false },
            ],
            // L'arrivée des retours (2026-10-13) : même forme que `courbe`, et ses chiffres.
            courbe: { mode: 'heure', etiquettes: Array.from({ length: 24 }, (_, i) => i),
              actuel: [0,0,0,0,0,0,0,0,1,0,1,0,0,1,0,0,0,0,0,0,0,0,0,0], precedent: [0,0,0,0,0,0,0,0,0,1,0,0,1,0,0,1,0,0,0,0,0,0,0,0], courant: 14 },
            kpi: { retours: 3, valeur: 429.85, taux: 13, ecartRetours: 0, ecartValeur: 22, ecartTaux: -1.3 } },
          },
          tuiles: {
            produits: { actifs: 42, variantesReappro: 12, produitsBas: 4 },
            commandes: { total: 128, enAttente: 3 },
            clients: { actifs: 87, inactifs: 5 },
            revenus: { brut: 15230.5, rembourse: 320, net: 14910.5, factures: 96 },
            messagerie: 2, retoursNouveaux: 1, retoursExpirent: 1,
          },
          // Ce qu'il reste a faire (#25) : la bande et les tuiles neuves.
          aFaire: {
            aTraiter: 7, enLivraison: 3, ruptures: 2, avis: 4,
            facturesRetard: 2, facturesRetardMontant: 412.91,
            incidentsOuverts: 1, incidentsCai: 1,
          },
          recentesCommandes: [
            { oid: 'o251', numero: 'SZ-100251', date: '2026-08-08T14:00:00Z', client: 'Josée Lafleur', total: 302.96, statut: 'pending', statutLibelle: 'En attente', prioritaire: true },
            { oid: 'o249', numero: 'SZ-100249', date: '2026-08-08T11:00:00Z', client: 'Marc Dubé', total: 89.95, statut: 'shipped', statutLibelle: 'En livraison' }, // libellé recopié de admin.js (ORDER_STATUS)
            { oid: 'o242', numero: 'SZ-100242', date: '2026-08-07T16:00:00Z', client: 'Anne Roy', total: 145.0, statut: 'delivered', statutLibelle: 'Livrée' },
            { oid: 'o238', numero: 'SZ-100238', date: '2026-08-07T09:00:00Z', client: 'Luc Simard', total: 45.0, statut: 'cancelled', statutLibelle: 'Annulée' },
          ],
          recentesFactures: [
            { oid: 'o251', fid: 'f47028', numero: 'FAC-0002-47028', date: '2026-08-08T14:00:00Z', client: 'Josée Lafleur', total: 302.96, statut: 'paid', statutLibelle: 'Payée' },
            { oid: 'o249', fid: 'f46981', numero: 'FAC-0002-46981', date: '2026-08-07T10:00:00Z', client: 'Marc Dubé', total: 89.95, statut: 'overdue', statutLibelle: 'En retard' },
          ],
          taux: { genre: 'secours', rate: 1.3567 },
        },
        'tableau:tuiles': { ok: true },
        'tableau:ouvrir': { ok: true },
        'tableau:sauvegarde': { ok: true, aucune: false, quand: '13 aout 2026, 00:12', jours: 1, taille: '17,4 Mo', total: 2 },
        identite: IDENTITE,
      },
    },
    {
      /* Journee CALME : rien a faire. La bande << A faire maintenant >> ne doit
         PAS paraitre — une bande qui annonce << rien a faire >> finit par ne
         plus etre lue. Et la sauvegarde date de 45 jours : la tuile doit
         alarmer, pas se fondre dans le decor. */
      nom: 'journée calme, sauvegarde vieille',
      id: '',
      reponses: {
        /* ⚠⚠ LE MODE USAGE EXCLUSIF ACTIF. Sans cet état, le bouton « Mode
           exclusif : ACTIF » serait du code jamais exécuté — l angle mort qui a
           laissé la ligne de diagnostic de « Personnel connecté » sous le seuil
           de lisibilité pendant des jours.
           ⚠ POSÉ SUR UN CAS QUI A DÉJÀ SES DONNÉES, plutôt que dans un cas neuf :
           un sixième cas qui ne déclarerait que cette op mourrait sur `D.tuiles`
           (le faux pont rend `{ok:true}` pour ce qu on ne déclare pas), et le
           recopier ferait vivre deux fois le même jeu de tuiles.
           ⚠ CE QU IL ÉPROUVE, ET CE QU IL N ÉPROUVE PAS : le harnais ne clique
           pas, donc le panneau reste replié et son FORMULAIRE n est pas dessiné.
           Ce cas éprouve la présence du bouton et son libellé, qui dépendent tous
           deux de cette réponse. Mieux vaut l écrire que croire l inverse.
           ⚠ Un `ok: false` ici ferait DISPARAÎTRE le bouton : c est ainsi qu il
           est masqué pour qui n est pas administrateur général, sans que cette
           fenêtre ait à connaître le rôle. */
        'maintenance:etat': { ok: true, actif: true,
          debut: '2026-09-09T22:00', fin: '2026-09-10T02:00',
          message: 'Mise à jour du système de facturation.',
          moi: true, dureeMaxJ: 30, nipMin: 6, nipMax: 12,
          phrase: 'Une maintenance est en cours : l’application ne sera pas disponible'
            + ' entre mercredi le 9 septembre à 22h00 et jeudi le 10 septembre à 02h00.' },
        'maintenance:ecrire': { ok: true, actif: false },
        'tableau:lire': {
          ok: true, annee: 2026, annees: [2026],
          cfgTuiles: {},
          tuiles: {
            produits: { actifs: 42, variantesReappro: 0, produitsBas: 0 },
            commandes: { total: 12, enAttente: 0 },
            clients: { actifs: 87, inactifs: 0 },
            revenus: { brut: 1500, rembourse: 0, net: 1500, factures: 9 },
            messagerie: 0, retoursNouveaux: 0, retoursExpirent: 0,
          },
          aFaire: { aTraiter: 0, enLivraison: 0, ruptures: 0, avis: 0,
            facturesRetard: 0, facturesRetardMontant: 0,
            incidentsOuverts: 0, incidentsCai: 0 },
          recentesCommandes: [], recentesFactures: [], taux: null,
        },
        'tableau:sauvegarde': { ok: true, aucune: false, quand: '30 juin 2026, 03:00', jours: 45, taille: '16,3 Mo', total: 1 },
        identite: IDENTITE,
      },
    },
    {
      /* AUCUNE sauvegarde : c'est l'etat le plus grave que cette tuile puisse
         dire, et il ne doit pas ressembler a une ligne d'information. */
      nom: 'aucune sauvegarde',
      id: '',
      reponses: {
        'tableau:lire': {
          ok: true, annee: 'all', annees: [2026], cfgTuiles: {},
          tuiles: {
            produits: { actifs: 1, variantesReappro: 0, produitsBas: 0 },
            commandes: { total: 0, enAttente: 0 },
            clients: { actifs: 0, inactifs: 0 },
            revenus: { brut: 0, rembourse: 0, net: 0, factures: 0 },
            messagerie: 0, retoursNouveaux: 0, retoursExpirent: 0,
          },
          aFaire: { aTraiter: 0, enLivraison: 0, ruptures: 0, avis: 0,
            facturesRetard: 0, facturesRetardMontant: 0,
            incidentsOuverts: 0, incidentsCai: 0 },
          recentesCommandes: [], recentesFactures: [], taux: null,
        },
        'tableau:sauvegarde': { ok: true, aucune: true },
        identite: IDENTITE,
      },
    },
    {
      /* Pas le droit `backups` : la tuile disparait, elle ne dit pas << refuse >>.
         Annoncer l'etat des sauvegardes a qui n'y a pas acces serait une fuite. */
      nom: 'sauvegarde refusée (droit)',
      id: '',
      reponses: {
        'tableau:lire': {
          ok: true, annee: 'all', annees: [2026], cfgTuiles: {},
          tuiles: {
            produits: { actifs: 3, variantesReappro: 0, produitsBas: 0 },
            commandes: { total: 1, enAttente: 0 },
            clients: { actifs: 2, inactifs: 0 },
            revenus: { brut: 10, rembourse: 0, net: 10, factures: 1 },
            messagerie: 0, retoursNouveaux: 0, retoursExpirent: 0,
          },
          aFaire: { aTraiter: 0, enLivraison: 0, ruptures: 0, avis: 0,
            facturesRetard: 0, facturesRetardMontant: 0,
            incidentsOuverts: 0, incidentsCai: 0 },
          recentesCommandes: [], recentesFactures: [], taux: null,
        },
        'tableau:sauvegarde': { ok: false, motif: 'droit' },
        identite: IDENTITE,
      },
    },
    {
      // Le refus de droit : la fenetre doit le dire, pas rester sur Chargement.
      nom: 'rôle sans tableau de bord',
      id: '',
      reponses: {
        'tableau:lire': { ok: false, motif: 'droit' },
        identite: IDENTITE,
      },
    },
  ],

  // ── PRODUITS EN VENTE (la liste) ───────────────────────────────────────────
  'produits.js': [
    {
      // ⚠ FORME REELLE de produits:liste (pont.js -> Admin._produitLigne) :
      // les trois etats de la pastille d inventaire (rupture, a commander,
      // seuil non atteint), un solde, une vente finale et une liquidation.
      nom: 'liste garnie',
      id: '',
      reponses: {
        'produits:liste': {
          ok: true, peutVenteFinale: true, peutLot: true,
          lignes: [
            { id: 'prod_1', nom: 'Robe Élégance mi-longue', categorie: 'Robes', couleurCat: '#c97e9a', tag: 'Nouveauté',
              finalSale: false, liquidation: false, prix: 129.99, solde: 89.99,
              stockTotal: 24, variantesBas: 0, bassesDetail: '', panier: 3, cree: '2026-08-05T10:00:00Z' },
            { id: 'prod_2', nom: 'Manteau d’hiver Aurore', categorie: 'Manteaux', couleurCat: '#7e9ac9', tag: '',
              finalSale: true, liquidation: false, prix: 249.0, solde: 0,
              stockTotal: 0, variantesBas: 2, bassesDetail: 'S-Noir : 0/2, M-Noir : 0/2', panier: 0, cree: '2026-07-28T09:00:00Z' },
            { id: 'prod_3', nom: 'Jupe plissée Camélia', categorie: 'Jupes', tag: 'Solde',
              finalSale: false, liquidation: true, prix: 59.5, solde: 0,
              stockTotal: 7, variantesBas: 1, bassesDetail: 'M-Rouge : 1/3', panier: 1, cree: '2026-07-15T14:00:00Z' },
          ],
          total: 3, pages: 1, page: 0,
          cats: [{ cle: 'robes', nom: 'Robes' }, { cle: 'manteaux', nom: 'Manteaux' }, { cle: 'jupes', nom: 'Jupes' }],
          etiquettes: ['Nouveauté', 'Solde'],
          aFinal: true, aLiq: true,
          stats: { actifs: 3, ruptures: 1, venteFinale: 1, categories: 3, aCommander: 2 },
        },
        'produits:ouvrir': { ok: true },
        'produits:nouveau': { ok: true },
        /* Deux cadenas (2026-09-25) : la pastille de verrou n etait mesuree par
           AUCUN banc — une fiche tenue par une collegue, une par soi-meme. */
        'verrous:liste': { ok: true, portees: { products: {
          prod_1: { par: 'Julie Roy', mine: false, depuis: '14 h 02' },
          prod_3: { par: 'Moi', mine: true, depuis: '14 h 10' } } } },
        identite: IDENTITE,
      },
    },
    {
      // Le refus de droit : la fenetre doit le dire, pas rester sur Chargement.
      nom: 'rôle sans produits',
      id: '',
      reponses: {
        'produits:liste': { ok: false, motif: 'droit' },
        identite: IDENTITE,
      },
    },
  ],

  // ── JOURNAL D'ENVOI ────────────────────────────────────────────────────────
  'journal.js': [
    {
      // ⚠ FORME REELLE de journal:liste (coeur Newsletter._journalDonnees).
      nom: 'journal garni',
      id: '',
      reponses: {
        'journal:liste': {
          ok: true, peutModifier: true, total: 3, envoyes: 2, echecs: 1,
          lignes: [
            { date: '08-08-2026 10:12', genre: 'Campagne', reference: 'Soldes d’été',
              courriel: 'marie@example.com', envoye: true, test: false, detail: 're_abc123' },
            { date: '08-08-2026 10:12', genre: 'Campagne', reference: 'Soldes d’été',
              courriel: 'julie@example.com', envoye: false, test: false,
              detail: 'adresse rejetée par le serveur' },
            { date: '05-08-2026 09:00', genre: 'Chaîne', reference: 'Bienvenue (étape 1)',
              courriel: 'anne@example.com', envoye: true, test: true, detail: 're_def456' },
          ],
        },
        'journal:vider': { ok: true, efface: 3 },
        identite: IDENTITE,
      },
    },
    {
      nom: 'journal vide',
      id: '',
      reponses: {
        'journal:liste': { ok: true, peutModifier: true, total: 0, envoyes: 0, echecs: 0, lignes: [] },
        identite: IDENTITE,
      },
    },
    {
      nom: 'refus de droit',
      id: '',
      reponses: {
        'journal:liste': { ok: false, motif: 'droit' },
        identite: IDENTITE,
      },
    },
  ],

  // ── ABONNÉS DE L'INFOLETTRE ────────────────────────────────────────────────
  'abonnes.js': [
    {
      // ⚠ FORME REELLE de abonnes:liste (coeur Newsletter._abonnesDonnees).
      nom: 'liste garnie',
      id: '',
      reponses: {
        'abonnes:liste': {
          ok: true, peutModifier: true, actifs: 2, desabonnes: 1,
          abonnes: [
            { id: 'a1', courriel: 'marie@example.com', prenom: 'Marie', source: 'footer',
              sourceLibelle: 'Pied de page', date: '2026-07-12', actif: true, retireLe: '' },
            { id: 'a2', courriel: 'julie@example.com', prenom: '', source: 'checkout',
              sourceLibelle: 'Commande', date: '2026-06-30', actif: true, retireLe: '' },
            { id: 'a3', courriel: 'anne@example.com', prenom: 'Anne', source: 'import',
              sourceLibelle: 'Import', date: '2026-05-02', actif: false, retireLe: '2026-07-01' },
          ],
        },
        'abonnes:ajouter': { ok: true, courriel: 'nouvelle@example.com', reactive: false },
        'abonnes:basculer': { ok: true, courriel: 'marie@example.com', actif: false },
        'abonnes:supprimer': { ok: true, courriel: 'anne@example.com' },
        'abonnes:importer': { ok: true, lues: 5, ajoutes: 3, deja: 1, refuses: 1 },
        identite: IDENTITE,
      },
    },
    {
      nom: 'aucun abonne',
      id: '',
      reponses: {
        'abonnes:liste': { ok: true, peutModifier: true, actifs: 0, desabonnes: 0, abonnes: [] },
        identite: IDENTITE,
      },
    },
    {
      nom: 'refus de droit',
      id: '',
      reponses: {
        'abonnes:liste': { ok: false, motif: 'droit' },
        identite: IDENTITE,
      },
    },
  ],

  // ── CAMPAGNES ET CHAÎNES DE L'INFOLETTRE ───────────────────────────────────
  // ⚠ DEUX CAS D'OUVERTURE, et ce n'est pas du zèle : l'onglet Campagnes et
  // l'onglet Chaînes ne traversent pas le même dessin. Le second s'ouvre par
  // l'argument de page (id = 'chaines'), comme le fait PAGES_ANCRABLES pour la
  // vue par défaut.
  'campagnes.js': [
    /* ⚠ LES DEUX ECRANS QUI ECRIVENT — atteints par « :neuve », l identifiant
       d ouverture. Le banc ne clique pas : sans eux, les seuls ajouts de ce
       lot resteraient hors de tout controle. C est l angle mort de #32. */
    {
      nom: 'formulaire — nouvelle campagne',
      id: 'campagnes:neuve',
      reponses: {
        'campagnes:form': {
          ok: true, peutModifier: true, campagne: null,
          segments: [{ cle: 'all', nom: 'Tous les abonnés' },
            { cle: 'clients', nom: 'Clients avec commandes' }],
          canaux: [{ cle: 'email', nom: 'Courriel' }, { cle: 'both', nom: 'Courriel + SMS' },
            { cle: 'sms', nom: 'SMS' }],
          modeles: [{ cle: 'welcome', nom: '🌸 Bienvenue' }, { cle: 'promo', nom: '🔥 Promotion & Soldes' }] /* noms recopiés de newsletter.js (modèles) */,
          abonnesActifs: 412, smsDestinataires: 88, smsPret: true,
        },
        'nl:modele': { ok: true, nom: '🌸 Bienvenue', sujet: 'Bienvenue chez SANDRIZA !',
          html: '<h1>Bienvenue, {{firstName}} !</h1>' },
        'nl:apercu': { ok: true, html: '<html><body><h1>Bienvenue, Marie !</h1></body></html>' },
        'campagnes:ecrire': { ok: true, id: 'camp_0009', nom: 'Rentrée', cree: true },
        /* ⚠⚠ LE CATALOGUE DES BLOCS (3.53.0). Sans lui, la palette des neuf
           types est VIDE : les boutons d ajout, les cartes de bloc et leurs champs
           ne seraient dessinés nulle part, et l éditeur qu on vient de porter
           resterait hors de tout contrôle — exactement l angle mort qu on
           reproche à l ancien lanceur de lot. */
        'nl:blocsCatalogue': BLOCS_CATALOGUE,
        'nl:blocsHtml': { ok: true, html: '<h1>Bienvenue, {{firstName}} !</h1>' },
        'session:activite': { ok: true },
        identite: IDENTITE,
      },
    },
    /* ⚠ LE MÊME ÉCRAN, MAIS AVEC DES BLOCS DÉJÀ EN PLACE. Le cas ci-dessus ouvre
       une campagne NEUVE : ses blocs sont vides, donc on n y voit que le message
       << aucun bloc >>. Celui-ci part d une campagne dont le corps existe, ce qui
       fait dessiner une carte, ses champs et ses trois boutons (monter, descendre,
       retirer). Deux cas, deux surfaces distinctes. */
    {
      nom: 'formulaire de campagne, corps d\u00e9j\u00e0 \u00e9crit',
      id: 'campagnes:neuve',
      reponses: {
        'campagnes:form': {
          ok: true, peutModifier: true,
          campagne: { id: 'camp_0007', nom: 'Rentrée', sujet: 'Nos nouveautés',
            segment: 'all', canal: 'email', sms: '',
            html: '<h1 style="font-size:28px">Bienvenue, {{firstName}} !</h1>' },
          segments: [{ cle: 'all', nom: 'Tous les abonnés' }],
          canaux: [{ cle: 'email', nom: 'Courriel' }],
          modeles: [{ cle: 'welcome', nom: 'Bienvenue' }],
          abonnesActifs: 412, smsDestinataires: 0, smsPret: false,
        },
        'nl:blocsCatalogue': BLOCS_CATALOGUE,
        'nl:blocsHtml': { ok: true, html: '<h1>Bienvenue, {{firstName}} !</h1>' },
        'nl:apercu': { ok: true, html: '<html><body><h1>Bienvenue, Marie !</h1></body></html>' },
        'session:activite': { ok: true },
        identite: IDENTITE,
      },
    },
    {
      // Le jeu rend une chaîne GARNIE bien que l'écran soit ouvert en création :
      // c'est voulu, c'est le seul moyen de faire dessiner la liste d'étapes.
      nom: 'formulaire de chaîne, étapes garnies',
      id: 'chaines:neuve',
      reponses: {
        'chaines:form': {
          ok: true, peutModifier: true,
          // ⚠ Une chaine GARNIE : sans etapes, la liste d etapes (delais,
          // sujets, corps, modeles) ne serait jamais dessinee.
          chaine: { id: 'chain_0002', nom: 'Bienvenue en trois temps',
            description: 'Trois courriels après l’inscription',
            declencheur: 'subscribe', statut: 'active',
            etapes: [
              { sujet: 'Bienvenue !', html: '<p>Merci {{firstName}}</p>', jours: 0, heures: 0 },
              { sujet: 'Nos essentiels', html: '<p>À découvrir</p>', jours: 3, heures: 0 },
            ] },
          declencheurs: [{ cle: 'subscribe', nom: 'Nouvel abonné' },
            { cle: 'purchase', nom: 'Après achat' },
            { cle: 'abandoned_cart', nom: 'Panier abandonné' },
            { cle: 'new_collection', nom: 'Nouvelle collection' },
            { cle: 'manual', nom: 'Manuel' }],
          modeles: [{ cle: 'welcome', nom: '🌸 Bienvenue' }],
        },
        'nl:modele': { ok: true, nom: '🌸 Bienvenue', sujet: 'Bienvenue !', html: '<h1>Bienvenue</h1>' },
        'nl:apercu': { ok: true, html: '<html><body><h1>Bienvenue</h1></body></html>' },
        'chaines:ecrire': { ok: true, id: 'chain_0002', nom: 'Bienvenue', cree: false, etapes: 2 },
        'session:activite': { ok: true },
        identite: IDENTITE,
      },
    },
    /* SEGMENTS COMPOSABLES — la liste et le constructeur. Le jeu porte un
       segment UTILISÉ par une campagne (le refus de suppression se dessine)
       et un segment à portée NULLE (l'avertissement « n'enverrait rien »). */
    {
      nom: 'segments composés',
      id: 'segments',
      reponses: {
        'segments:donnees': SEGMENTS_JEU,
        'session:activite': { ok: true },
        identite: IDENTITE,
      },
    },
    {
      nom: 'constructeur de segment',
      id: 'segments:neuve',
      reponses: {
        'segments:donnees': SEGMENTS_JEU,
        'segments:apercu': { ok: true, compte: 14, total: 412 },
        'segments:ecrire': { ok: true, id: 'seg_0001', nom: 'Clients robes, 300 $+',
          cree: true, nuage: true, compte: 14 },
        'session:activite': { ok: true },
        identite: IDENTITE,
      },
    },
    {
      // ⚠ FORME REELLE de campagnes:liste (coeur Newsletter._campagnesDonnees).
      nom: 'campagnes garnies',
      id: '',
      reponses: {
        'campagnes:liste': {
          ok: true, peutModifier: true, resendPret: true, modeTest: false, courrielTest: '',
          expediteur: 'SANDRIZA <infolettre@sandriza.com>',
          abonnesActifs: 412, smsPret: true, smsDestinataires: 88,
          envoyees: 3, brouillons: 2, courrielsEnvoyes: 1180, courrielsEchoues: 4,
          campagnes: [
            { id: 'camp_0007', nom: 'Rentrée — nouveautés', sujet: 'Les nouveautés de la rentrée',
              segment: 'all', segmentLibelle: 'Tous les abonnés', canal: 'email',
              canalLibelle: 'Courriel', etat: 'draft', etatLibelle: 'Brouillon',
              envoyes: 0, echecs: 0, date: '', creeLe: '2026-08-07', destinataires: 412 },
            { id: 'camp_0006', nom: 'Soldes d’été', sujet: 'Jusqu’à 40 % de réduction',
              segment: 'clients', segmentLibelle: 'Clients avec commandes', canal: 'both',
              canalLibelle: 'Courriel + SMS', etat: 'sent', etatLibelle: 'Envoyée',
              envoyes: 388, echecs: 2, date: '2026-07-21', creeLe: '2026-07-20', destinataires: 296 },
          ],
        },
        'campagnes:envoyer': { ok: true, nom: 'Rentrée — nouveautés', envoyes: 412, echecs: 0,
          modeTest: false, courrielTest: '' },
        'campagnes:supprimer': { ok: true, nom: 'Rentrée — nouveautés', etaitEnvoyee: false },
        identite: IDENTITE,
      },
    },
    /* ⚠ LES STATISTIQUES D UNE CAMPAGNE (2026-10-16) — ouvertes par « campagnes:stats:<id> ».
       FORME REELLE : Newsletter._campagneStatsCoeur (newsletter.js) + nl-stats.php pour
       engagement (heures en UTC, « 2026-10-15T23 »). Trois etats : garnie, partie AVANT le
       branchement du suivi (premierEvenement apres l envoi), et serveur sans secret. */
    {
      nom: 'statistiques — campagne garnie',
      id: 'campagnes:stats:camp_0006',
      exige: ['data-sto="dest"', 'st-retour'],
      reponses: {
        identite: IDENTITE,
        'campagnes:stats': STATS_CAMP({}),
      },
    },
    {
      nom: 'statistiques — partie avant le branchement du suivi',
      id: 'campagnes:stats:camp_0005',
      reponses: {
        identite: IDENTITE,
        'campagnes:stats': STATS_CAMP({ vide: true }),
      },
    },
    {
      nom: 'statistiques — secret du webhook absent',
      id: 'campagnes:stats:camp_0006',
      reponses: {
        identite: IDENTITE,
        'campagnes:stats': STATS_CAMP({ sansSecret: true }),
      },
    },
    {
      // ⚠ FORME REELLE de chaines:liste (coeur Newsletter._chainesDonnees).
      nom: 'chaines garnies',
      id: 'chaines',
      reponses: {
        'chaines:liste': {
          ok: true, peutModifier: true, envoisPermis: true, actives: 1, enAttente: 14, dues: 5,
          chaines: [
            { id: 'chain_0002', nom: 'Bienvenue', description: 'Trois messages après l’inscription',
              declencheur: 'subscribe', declencheurLibelle: 'Nouvel abonné', active: true,
              inscriptionsActives: 14, inscriptionsFinies: 121,
              etapes: [
                { no: 1, delai: 'Immédiat', sujet: 'Bienvenue chez Sandriza' },
                { no: 2, delai: 'J+3', sujet: 'Nos coupes, expliquées' },
                { no: 3, delai: 'J+7', sujet: 'Votre code de bienvenue expire bientôt' },
              ] },
            { id: 'chain_0001', nom: 'Panier abandonné', description: '',
              declencheur: 'abandoned_cart', declencheurLibelle: 'Panier abandonné', active: false,
              inscriptionsActives: 0, inscriptionsFinies: 42, etapes: [] },
          ],
        },
        'chaines:basculer': { ok: true, nom: 'Bienvenue', active: false, nuage: true, enCours: 14 },
        'chaines:supprimer': { ok: true, nom: 'Panier abandonné', perdues: 0, nuage: true },
        'chaines:traiter': { ok: true, traitees: 5, envoyes: 5, echecs: 0 },
        identite: IDENTITE,
      },
    },
    {
      nom: 'refus de droit',
      id: '',
      reponses: {
        'campagnes:liste': { ok: false, motif: 'droit' },
        identite: IDENTITE,
      },
    },
  ],

  // ── STATISTIQUES (GOOGLE ANALYTICS + TÉLÉPHONIE) ───────────────────────────
  // ⚠ DEUX CAS D'OUVERTURE : l'onglet Google Analytics et l'onglet Téléphonie
  // dessinent des choses complètement différentes. Le second s'ouvre par
  // l'argument de page (id = 'tel').
  'statistiques.js': [
    {
      // ⚠ FORME REELLE de stats:ga (coeur Admin._statsGaCoeur).
      nom: 'analytics garni',
      id: '',
      reponses: {
        'stats:ga': {
          ok: true, plage: '7d', plageLibelle: '7 jours',
          totaux: { visiteurs: 1284, sessions: 1791, pagesVues: 5320 },
          engagement: { dureeMoyenne: '2 min 14 s', rebond: '38,4 %', pagesParSession: '3,0',
            engagement: '61,6 %' },
          serie: [
            { date: '2026-08-03', vues: 640, visiteurs: 180 },
            { date: '2026-08-04', vues: 810, visiteurs: 202 },
            { date: '2026-08-05', vues: 0, visiteurs: 0 },
          ],
          pages: [
            { titre: 'Robes d’été', chemin: '/produit/robe-lin', vues: 940 },
            { titre: 'Accueil', chemin: '/', vues: 720 },
          ],
          pays: [{ nom: 'Canada', visiteurs: 1100 }, { nom: 'États-Unis', visiteurs: 140 }],
          villes: [{ nom: 'Québec', visiteurs: 410 }, { nom: 'Montréal', visiteurs: 380 }],
          appareils: [{ nom: 'Mobile', visiteurs: 790 }, { nom: 'Ordinateur', visiteurs: 470 }],
          sources: [{ nom: 'google', sessions: 900 }, { nom: 'instagram', sessions: 410 }],
          nouveauxConnus: [{ nom: 'Nouveaux visiteurs', visiteurs: 860 },
            { nom: 'Visiteurs connus', visiteurs: 424 }],
        },
        identite: IDENTITE,
      },
    },
    {
      // ⚠ FORME REELLE de stats:telephonie (coeur Admin._statsTelephonieCoeur).
      nom: 'telephonie garnie',
      id: 'tel',
      reponses: {
        'stats:telephonie': {
          ok: true, jours: 30,
          totaux: { appels: 62, entrants: 48, repondus: 51, manques: 11, minutes: 137,
            dureeMoyenne: '2 min 41 s', cout: '4,18 $US' },
          solde: '18,42 $US',
          serie: [{ date: '2026-08-06', appels: 4 }, { date: '2026-08-07', appels: 9 }],
          appels: [
            { de: '+14185550199', sens: 'entrant', statut: 'terminé', duree: 184,
              cout: '0,0170 $US', date: '2026-08-07 14:22:03' },
            { de: '+15145550142', sens: 'entrant', statut: 'sans réponse', duree: 0,
              cout: '', date: '2026-08-07 09:01:44' },
          ],
        },
        identite: IDENTITE,
      },
    },
    {
      // Le refus BLOQUANT : la fenetre doit le dire, pas rester vide en silence.
      nom: 'analytics non configure',
      id: '',
      reponses: {
        'stats:ga': { ok: false, motif: 'ga_sans_cle' },
        identite: IDENTITE,
      },
    },
  ],

  // ── FISCALITÉ ET IMPÔT ─────────────────────────────────────────────────────
  // ⚠ FORME RÉELLE de impot:donnees (cœur Admin._impotDonnees). TROIS cas
  // d'ouverture : les trois onglets ne partagent aucun dessin, et « Documents »
  // est celui qui déclenche des IMPRIMÉS fiscaux — il ne peut pas rester non
  // éprouvé. Plus un profil incomplet, qui doit se signaler en haut.
  /* ⚠ LES DEUX DERNIERS CAS SONT CEUX QUI MANQUAIENT (#33) : le profil
     d entreprise et l aide-memoire n existaient nulle part, et la fenetre y
     renvoyait quand meme. On les eprouve DANS LES DEUX ETATS du profil —
     complet et incomplet — parce que l ecran change de discours. */
  'impot.js': [
    { nom: 'TPS / TVQ', id: '', reponses: { 'impot:donnees': DONNEES_IMPOT, identite: IDENTITE } },
    { nom: 'mon entreprise', id: 'entreprise', reponses: { identite: IDENTITE,
      'impot:donnees': DONNEES_IMPOT,
      'impot:profil': { ok: true, peutEcrire: true, complet: true,
        profil: { name: 'Sandriza inc.', neq: '1170000000', tpsNo: '123456789 RT0001',
                  tvqNo: '1234567890 TQ0001', sinBn: '123456789', type: 'inc',
                  address: '12 rue de la Mode', city: 'Montreal', postal: 'H2X 1Y4',
                  phone: '514 555-0123', email: 'info@sandriza.com' },
        types: [{ v: 'autonome', l: 'Travailleur(se) autonome' }, { v: 'inc', l: 'Société par actions / Corporation' } /* libellés recopiés de admin.js (_IMPOT_TYPES) */] },
      'impot:profil:ecrire': { ok: true, peutEcrire: true, complet: true, profil: {}, types: [] } } },
    { nom: 'profil incomplet', id: 'entreprise', reponses: { identite: IDENTITE,
      'impot:donnees': DONNEES_IMPOT,
      'impot:profil': { ok: true, peutEcrire: true, complet: false,
        profil: { name: '', neq: '', tpsNo: '', tvqNo: '', sinBn: '', type: 'autonome',
                  address: '', city: '', postal: '', phone: '', email: '' },
        types: [{ v: 'autonome', l: 'Travailleur(se) autonome' }] } } },
    { nom: 'aide-memoire', id: 'memo', reponses: { identite: IDENTITE,
      'impot:donnees': DONNEES_IMPOT,
      // libellés recopiés de admin.js (_impotMemoDonnees)
      'impot:memo': { ok: true, annee: 2026, marque: 'SANDRIZA',
        remises: [{ date: '15 janv. 2026', libelle: 'Remise TPS/TVQ — T4 année précédente', note: 'Oct–Déc de l’année passée', passee: true }],
        declarations: [{ date: '30 avr. 2026', libelle: 'Déclaration impôt fédéral (T1)', note: 'Particulier — date limite sans pénalité', passee: false }],
        deductions: [{ libelle: 'Coût des marchandises vendues', detail: 'Factures fournisseurs · inventaire vendu · livraisons reçues' }],
        formulaires: [{ code: 'T2125', quoi: 'État des résultats des activités d’une entreprise (fédéral)', lien: '' },
                      { code: 'T1', quoi: 'Déclaration de revenus fédérale — particulier', lien: 'https://exemple.ca/t1' }] } } },
    { nom: 'revenus', id: 'revenus',
      reponses: { 'impot:donnees': Object.assign({}, DONNEES_IMPOT, { onglet: 'revenus' }), identite: IDENTITE } },
    { nom: 'documents', id: 'documents',
      reponses: { 'impot:donnees': Object.assign({}, DONNEES_IMPOT, { onglet: 'documents' }),
        'impot:document': { ok: true, annee: 2026, trimestre: 0 }, identite: IDENTITE } },
    {
      // ⚠ PROFIL INCOMPLET : un document imprimé sans numéro de taxe n'est pas
      // recevable, et l'on ne s'en aperçoit qu'après l'avoir envoyé.
      nom: 'profil incomplet',
      id: 'documents',
      reponses: {
        'impot:donnees': Object.assign({}, DONNEES_IMPOT, { onglet: 'documents',
          profil: { complet: false, nom: '', neq: '', tps: '', tvq: '' } }),
        identite: IDENTITE,
      },
    },
  ],

  // ── CONCILIATION BANCAIRE ──────────────────────────────────────────────────
  // ⚠ FORME RÉELLE de banque:donnees (cœur BankRec._banqueDonnees).
  // SIX cas, et chacun dessine autre chose :
  //   « liste » est l'écran d'entrée ;
  //   les QUATRE onglets ne partagent aucun dessin, et trois d'entre eux ne
  //     s'atteignent qu'au clic — sans état d'ouverture, aucun jeu ne les
  //     dessinerait jamais, et ils seraient vus pour la première fois en
  //     production (c'est exactement le trou qu'on a payé sur l'annuaire) ;
  //   « verrouillée » est le cas où TOUS les boutons d'écriture disparaissent :
  //     s'il n'était pas éprouvé, on ne saurait pas si l'écran se dessine
  //     encore une fois la pièce close.
  'banque.js': (function(){
    var REC = {
      id: 'rec_0001', label: 'Conciliation juillet 2026', status: 'in_progress',
      notes: 'Le dépôt du 31 arrive le 2 août — reporté au mois suivant.',
      createdAt: '2026-08-01T12:00:00Z', updatedAt: '2026-08-09T12:00:00Z', lockedAt: null,
      bankEntries: [
        { id: 'be_1', date: '2026-07-03', description: 'Dépôt Square', type: 'dépôt',
          amount: 1840.25, status: 'matched', matchedPayoutId: 'sp_1', notes: '' },
        { id: 'be_2', date: '2026-07-17', description: 'Dépôt Square', type: 'dépôt',
          amount: 2210.00, status: 'unmatched', matchedPayoutId: null, notes: '' },
        { id: 'be_3', date: '2026-07-22', description: 'Retrait — hébergement', type: 'retrait',
          amount: -62.35, status: 'unmatched', matchedPayoutId: null, notes: 'Render' },
      ],
      squarePayouts: [
        { id: 'sp_1', arrivalDate: '2026-07-03', periodFrom: '2026-07-01', periodTo: '2026-07-02',
          amount: 1840.25, description: 'Dépôt Square — 2026-07 (58 tx)', status: 'matched',
          matchedEntryId: 'be_1', txIds: [], notes: 'Brut: 1 902,10 $ | Frais: 61,85 $', source: 'square_cache' },
        { id: 'sp_2', arrivalDate: '2026-07-22', periodFrom: '2026-07-22', periodTo: '2026-07-22',
          amount: -62.35, description: 'Dépense — Site web · Render', status: 'unmatched',
          matchedEntryId: null, txIds: [], notes: '', source: 'expense', expId: 'exp_9' },
      ],
      adjustments: [],
    };
    var RESUME = { bankTotal: 3987.90, squareTotal: 1777.90, adjTotal: 0,
                   difference: 2210.00, isBalanced: false,
                   matchedBank: 1, unmatchedBank: 2, unmatchedSquare: 1 };
    var SQUARE = { nbTx: 58, brut: 1902.10, frais: 61.85, net: 1840.25 };
    var LISTE = [
      { id: 'rec_0001', label: 'Conciliation juillet 2026', status: 'in_progress',
        createdAt: '2026-08-01T12:00:00Z', updatedAt: '2026-08-09T12:00:00Z', lockedAt: null,
        nbBanque: 3, nbVersements: 2, resume: RESUME },
      { id: 'rec_0002', label: 'Conciliation juin 2026', status: 'locked',
        createdAt: '2026-07-02T12:00:00Z', updatedAt: '2026-07-05T12:00:00Z',
        lockedAt: '2026-07-05T12:00:00Z', nbBanque: 5, nbVersements: 5,
        resume: { bankTotal: 5120.00, squareTotal: 5120.00, adjTotal: 0, difference: 0,
                  isBalanced: true, matchedBank: 5, unmatchedBank: 0, unmatchedSquare: 0 } },
    ];
    var BASE = { ok: true, annee: 2026, annees: [2026, 2025], liste: LISTE, peutEcrire: true };
    var DETAIL = Object.assign({}, BASE, { rec: REC, resume: RESUME, square: SQUARE, verrouille: false });
    var onglet = function(nom, id){ return { nom: nom, id: id,
      reponses: { 'banque:donnees': DETAIL, identite: IDENTITE } }; };
    return [
      { nom: 'liste', reponses: { 'banque:donnees': BASE, identite: IDENTITE } },
      onglet('relevé', 'releve'),
      onglet('dépôts et sorties', 'depots'),
      onglet('appariement', 'appariement'),
      onglet('résumé', 'resume'),
      {
        // ⚠ VERROUILLÉE : plus un seul bouton d'écriture. Le cœur refuse déjà
        // toute écriture ; ce cas-ci prouve que l'écran, lui, se dessine encore.
        nom: 'verrouillée',
        id: 'resume',
        reponses: {
          'banque:donnees': Object.assign({}, BASE, {
            rec: Object.assign({}, REC, { status: 'locked', lockedAt: '2026-08-09T18:00:00Z' }),
            resume: Object.assign({}, RESUME, { difference: 0, isBalanced: true }),
            square: SQUARE, verrouille: true,
          }),
          identite: IDENTITE,
        },
      },
    ];
  })(),

  // ── CONSOMMATION FAL.AI ────────────────────────────────────────────────────
  // ⚠ FORME RÉELLE de fal:suivi (fal-proxy.php, actions resume et journal).
  // TROIS cas : la consommation, l'historique — une VUE ENTIÈRE que rien d'autre
  // n'atteint — et le registre VIDE, qui est le premier écran tant qu'aucun
  // traitement n'a tourné. Sans ce dernier, l'écran d'accueil de la fonction
  // serait dessiné pour la première fois en production.
  'fal.js': (function(){
    var PAR_MODELE = [
      { modele: 'fal-ai/flux-pro/kontext', geste: 'humain', appels: 12, cout: 0.48,
        reussis: 11, coutsReels: 12 },
      { modele: 'fal-ai/flux-pro/kontext', geste: 'fantome', appels: 31, cout: 1.24,
        reussis: 31, coutsReels: 0 },
      { modele: 'fal-ai/birefnet', geste: 'detourage', appels: 84, cout: 0.168,
        reussis: 82, coutsReels: 40 },
    ];
    var PAR_JOUR = [
      { jour: '2026-08-09', appels: 44, cout: 0.92 },
      { jour: '2026-08-08', appels: 61, cout: 0.71 },
      { jour: '2026-08-07', appels: 22, cout: 0.30 },
    ];
    var BASE = { ok: true, parModele: PAR_MODELE, parJour: PAR_JOUR,
                 total: 1.888, appels: 127, coutsReels: 52,
                 tableauDeBord: 'https://fal.ai/dashboard/billing', evenements: [],
                 soldeSaisi: 25.00, soldeDate: '2026-08-01T00:00:00Z', consoDepuis: 1.20 };
    var PR_OK = { ok: true, compte: { available: 83, subscription: 100, plan: 'plus' },
                  sandbox: { utilise: 42, quotaMois: 1000, quotaJour: 100, estime: true },
                  prixEdit: 0.10 };
    return [
      { nom: 'consommation', reponses: { 'fal:suivi': BASE, 'photoroom:compte': PR_OK, identite: IDENTITE } },
      {
        nom: 'historique',
        id: 'historique',
        reponses: {
          'fal:suivi': Object.assign({}, BASE, { evenements: [
            { au: '2026-08-09T15:02:11Z', modele: 'fal-ai/birefnet', geste: 'detourage',
              qui: 'bbrousseau', ms: 4120, ok: true, erreur: '', cout: 0.002, coutReel: true },
            { au: '2026-08-09T15:00:02Z', modele: 'fal-ai/flux-pro/kontext', geste: 'fantome',
              qui: 'bbrousseau', ms: 18400, ok: true, erreur: '', cout: 0.04, coutReel: false },
            // ⚠ UN ECHEC AVEC SON MESSAGE : c'est la ligne qu'on vient chercher,
            // et elle a son propre dessin (une seconde rangee sous la premiere).
            { au: '2026-08-09T14:58:40Z', modele: 'fal-ai/flux-pro/kontext', geste: 'humain',
              qui: 'bbrousseau', ms: 900, ok: false,
              erreur: 'Exhausted balance. Please top up your account.', cout: 0, coutReel: false },
            // Un appel de chaque autre fournisseur : le journal complet les distingue par une pastille.
            { au: '2026-08-09T14:50:00Z', modele: 'photoroom/v2/edit', geste: 'fantome', qui: 'bbrousseau', ms: 6100,
              ok: true, erreur: '', cout: 0.1, coutReel: true, photoCode: 'PH-000042', photoNom: 'chemisier-soie.jpg', apercu: false },
            { au: '2026-08-09T14:40:00Z', modele: 'tnb/image_to_ghost_mannequin-v1/standard', geste: 'fantome', qui: 'bbrousseau', ms: 2600,
              ok: true, erreur: '', cout: 0.065, coutReel: true, photoCode: 'PH-000043', photoNom: 'veste-suede.jpg' },
          ] }),
          'photoroom:compte': PR_OK,
          'photos:liste': { ok: true, photos: [] },
          identite: IDENTITE,
        },
      },
      // ⚠ L ONGLET THE NEW BLACK (2026-10-18) : le faux pont rend la même réponse quel que soit l argument de
      // fal:suivi — elle porte donc À LA FOIS le résumé et le détail « tnb » (forme réelle de tnb-proxy.php,
      // action suivi), registre aux mots bruts compris (« delivered », « image_to_ghost_mannequin »).
      {
        nom: 'the new black',
        id: 'tnb',
        reponses: {
          'fal:suivi': Object.assign({}, BASE, {
            forfait: { nom: 'Business', prixMois: 65, creditsMois: 1000, cumulMax: 4000 }, prixCredit: 0.065,
            paliers: { standard: { credits: 1 }, pro: { credits: 3 }, ultra: { credits: 7 } },
            clePosee: true, credits: 1191, dollars: 77.42,
            registre: [
              { au: '2026-10-18T20:33:10Z', type: 'settle', credits: 0, note: 'delivered' },
              { au: '2026-10-18T20:33:01Z', type: 'hold', credits: -1, note: 'image_to_ghost_mannequin' },
              { au: '2026-10-18T20:29:40Z', type: 'settle', credits: 0, note: 'delivered' },
              { au: '2026-10-18T20:28:55Z', type: 'hold', credits: -1, note: 'image_to_ghost_mannequin-v1' },
              { au: '2026-10-18T19:04:12Z', type: 'refund', credits: 7, note: 'failed' },
              { au: '2026-10-18T19:03:30Z', type: 'hold', credits: -7, note: 'image_to_ghost_mannequin' },
              { au: '2026-10-18T12:00:00Z', type: 'plan', credits: 1000, note: 'monthly' },
            ],
            depense30j: { credits: 12, dollars: 0.78 },
            generations: [
              { au: '2026-10-18T20:33:10Z', palier: 'standard', ok: true, erreur: '', cout: 0.065, photoCode: 'PH-000112', photoNom: 'veste-suede-devant.jpg', qui: 'staff_sa001', ms: 2600 },
              { au: '2026-10-18T20:29:40Z', palier: 'pro', ok: true, erreur: '', cout: 0.195, photoCode: 'PH-000109', photoNom: 'robe-lin-noire.jpg', qui: 'staff_sa001', ms: 41200 },
              { au: '2026-10-18T19:04:12Z', palier: 'ultra', ok: false, erreur: 'Generation failed: garment not detected', cout: 0, photoCode: 'PH-000101', photoNom: 'jupe-plissee.jpg', qui: 'bbrousseau', ms: 18800 },
            ],
            mois: { mois: '2026-10', generations: 3, dollars: 0.195 },
            budget: { actif: true, mensuel: 50, depense: 3.1, restant: 46.9, mois: '2026-10' },
          }),
          'photoroom:compte': PR_OK,
          'photos:liste': { ok: true, photos: [] },
          identite: IDENTITE,
        },
      },
      {
        nom: 'aucun appel',
        reponses: {
          'fal:suivi': { ok: true, parModele: [], parJour: [], total: 0, appels: 0,
                         coutsReels: 0, evenements: [],
                         tableauDeBord: 'https://fal.ai/dashboard/billing' },
          'photoroom:compte': { ok: true, compte: null,
                                sandbox: { utilise: 0, quotaMois: 1000, quotaJour: 100, estime: true } },
          identite: IDENTITE,
        },
      },
    ];
  })(),

  // ── LIENS D'INSTALLATION ───────────────────────────────────────────────────
  // ⚠ FORME RÉELLE de liens:liste / liens:journal (adm-invite.php).
  // QUATRE cas, et chacun dessine autre chose :
  //   « registre garni » couvre les quatre états d'un lien — un seul état dessiné
  //     laisserait les trois autres pastilles non éprouvées ;
  //   « lien fraîchement fabriqué » est la carte qui montre le mot de passe UNE
  //     fois : elle n'apparaît qu'après un geste, donc sans état d'ouverture
  //     aucun jeu ne la dessinerait jamais ;
  //   « journal » est une VUE ENTIÈRE que rien d'autre n'atteint ;
  //   « registre vide » est le premier écran d'une installation neuve.
  'liens.js': [
    {
      nom: 'registre garni',
      reponses: {
        'liens:liste': { ok: true, liens: [
          { id: 'a1b2c3d4e5f6a1b2c3', etat: 'actif', genre: 'manuel',
            etiquette: 'Poste de la boutique', destinataire: 'boutique@exemple.ca',
            staffId: '', maxUsages: 1, usages: 0,
            expireLe: '2026-08-10T14:00:00Z', creeLe: '2026-08-09T14:00:00Z', creePar: 'bbrousseau',
            revoqueLe: '', revoquePar: '', motif: '',
            url: 'https://adm.sandriza.com/adm-invite.php?l=a1b2c3d4e5f6a1b2c3&s=x' },
          { id: 'b2c3d4e5f6a1b2c3d4', etat: 'revoque', genre: 'inscription',
            etiquette: 'Invitation — Marie Tremblay', destinataire: 'marie@exemple.ca',
            staffId: 'stf_0002', maxUsages: 3, usages: 1,
            expireLe: '2026-08-10T09:00:00Z', creeLe: '2026-08-09T09:00:00Z', creePar: 'bbrousseau',
            revoqueLe: '2026-08-09T11:30:00Z', revoquePar: 'bbrousseau', motif: 'Courriel envoyé à la mauvaise adresse',
            url: 'https://adm.sandriza.com/adm-invite.php?l=b2c3d4e5f6a1b2c3d4&s=x' },
          { id: 'c3d4e5f6a1b2c3d4e5', etat: 'expire', genre: 'manuel',
            etiquette: 'Comptable externe', destinataire: '', staffId: '',
            maxUsages: 0, usages: 4,
            expireLe: '2026-08-08T12:00:00Z', creeLe: '2026-08-01T12:00:00Z', creePar: 'bbrousseau',
            revoqueLe: '', revoquePar: '', motif: '',
            url: 'https://adm.sandriza.com/adm-invite.php?l=c3d4e5f6a1b2c3d4e5&s=x' },
          { id: 'd4e5f6a1b2c3d4e5f6', etat: 'epuise', genre: 'manuel',
            etiquette: 'Portable de rechange', destinataire: '', staffId: 'stf_0001',
            maxUsages: 2, usages: 2,
            expireLe: '2026-08-12T12:00:00Z', creeLe: '2026-08-09T12:00:00Z', creePar: 'bbrousseau',
            revoqueLe: '', revoquePar: '', motif: '',
            url: 'https://adm.sandriza.com/adm-invite.php?l=d4e5f6a1b2c3d4e5f6&s=x' },
        ] },
        'liens:comptes': { ok: true, comptes: [
          { id: 'stf_0001', nom: 'Bruno Brousseau', courriel: 'bbrousseau@exemple.ca' },
          { id: 'stf_0002', nom: 'Marie Tremblay', courriel: 'marie@exemple.ca' },
        ] },
        'liens:paquets': { ok: true, version: '2.10.0', paquets: [
          { cle: 'win-x64', nom: 'Windows 64 bits', note: 'La plupart des PC Windows.', taille: 78900087 },
        ] },
        identite: IDENTITE,
      },
    },
    {
      // Le formulaire ouvert : la liste des comptes à rattacher s'y dessine.
      nom: 'nouveau lien',
      id: 'nouveau',
      reponses: {
        'liens:liste': { ok: true, liens: [] },
        'liens:comptes': { ok: true, comptes: [
          { id: 'stf_0002', nom: 'Marie Tremblay', courriel: 'marie@exemple.ca' },
        ] },
        'liens:paquets': { ok: true, version: '2.10.0', paquets: [] },
        identite: IDENTITE,
      },
    },
    {
      nom: 'journal',
      id: 'journal',
      reponses: {
        'liens:journal': { ok: true, conservation: 365, evenements: [
          { au: '2026-08-09T15:02:11Z', canal: 'telechargement', lienId: 'a1b2c3d4e5f6a1b2c3',
            genre: 'telecharge', ip: '24.201.44.7', agent: 'Mozilla/5.0', qui: 'boutique@exemple.ca',
            detail: 'declinaison=win-x64 restant=0' },
          { au: '2026-08-09T15:01:40Z', canal: 'telechargement', lienId: 'a1b2c3d4e5f6a1b2c3',
            genre: 'mdp_refuse', ip: '24.201.44.7', agent: 'Mozilla/5.0', qui: '', detail: 'essai 1' },
          { au: '2026-08-09T14:00:02Z', canal: 'comptable', lienId: 'part_2026_t2',
            genre: 'comptable_ouvert', ip: '198.51.100.20', agent: 'Mozilla/5.0', qui: '', detail: '' },
        ] },
        identite: IDENTITE,
      },
    },
    {
      nom: 'registre vide',
      reponses: {
        'liens:liste': { ok: true, liens: [] },
        'liens:comptes': { ok: true, comptes: [] },
        'liens:paquets': { ok: true, version: '', paquets: [] },
        identite: IDENTITE,
      },
    },
  ],

  // ── LIENS COMPTABLES ───────────────────────────────────────────────────────
  // ⚠ FORME RÉELLE de comptable:donnees (cœur Backups._comptableDonnees).
  // QUATRE cas : « exercices garnis » couvre les deux états d'un partage (actif
  // et expiré) et un carnet peuplé ; « nouveau lien » ouvre le formulaire, qui
  // dessine les destinataires du carnet en cases à cocher ; « carnet » est la
  // seconde VUE ENTIÈRE, que rien d'autre n'atteint ; « aucun partage » est le
  // premier écran d'un exercice neuf. La carte du lien fraîchement fabriqué (le
  // mot de passe montré une seule fois) n'apparaît qu'après un geste — aucun
  // état d'ouverture ne peut la dessiner, comme pour les liens d'installation.
  // Configuration — Heures d'ouverture (palier 5, 1er onglet natif). Un seul cas :
  // le formulaire des 7 jours doit se dessiner à partir de config:heures:donnees.
  'heures.js': [
    { nom: 'heures', reponses: {
      identite: IDENTITE,
      'config:heures:donnees': { ok: true, peutModifier: true, cfg: {
        enabled: true, days: [
          { day: 'Lundi',     open: '09:00', close: '18:00', closed: false },
          { day: 'Mardi',     open: '09:00', close: '18:00', closed: false },
          { day: 'Mercredi',  open: '09:00', close: '18:00', closed: false },
          { day: 'Jeudi',     open: '09:00', close: '18:00', closed: false },
          { day: 'Vendredi',  open: '09:00', close: '17:00', closed: false },
          { day: 'Samedi',    open: '10:00', close: '17:00', closed: false },
          { day: 'Dimanche',  open: '',      close: '',      closed: true  },
        ] },
      },
    } },
  ],

  // Configuration — Pied de page (palier 5, 2e onglet natif).
  'footer.js': [
    { nom: 'footer', reponses: {
      identite: IDENTITE,
      'config:footer:donnees': { ok: true, peutModifier: true, marque: 'SANDRIZA', annee: 2026, cfg: {
        tagline: 'Mode féminine contemporaine · Québec',
        address: '123 rue Principale, Québec, QC G1A 1A1',
        addressEN: '123 Main Street, Quebec City, QC G1A 1A1',
        email: 'contact@sandriza.com', phone: '(418) 000-0000',
        tps: '123456789 RT0001', tvq: '9876543210 TQ0001',
      } },
    } },
  ],

  // Configuration — Thème et apparence (palier 5, 3e onglet natif).
  'apparence.js': [
    { nom: 'apparence', reponses: {
      identite: IDENTITE,
      'config:apparence:donnees': { ok: true, peutModifier: true, adm: 'ocean', store: '',
        admThemes: [
          { id: '',         label: 'Défaut',   bg: '#0e1825', accent: '#C49A6C' },
          { id: 'ocean',    label: 'Océan',    bg: '#04334d', accent: '#38BDF8' },
          { id: 'graphite', label: 'Graphite', bg: '#141414', accent: '#FBBF24' },
        ],
        storeThemes: [
          { id: '',      label: 'Défaut', bg: '#FDF8F5', accent: '#C49A6C' },
          { id: 'rose',  label: 'Rose',   bg: '#FFE4E6', accent: '#E11D48' },
        ] },
    } },
  ],

  // Configuration — Logos et marque (palier 5, 4e onglet natif). Trois cas :
  // un par onglet, pour que le garde-fou EXECUTE les trois dessins.
  'marque.js': [
    { nom: 'marque', reponses: {
      identite: IDENTITE,
      'config:marque:donnees': { ok: true, peutModifier: true,
        marque: { name: 'SANDRIZA', sub: 'ÉLÉGANCE · RAFFINEMENT · STYLE',
          slogan: 'RAFFINEMENT · STYLE', sloganEN: 'REFINEMENT · STYLE', letter: 'S',
          gradient: { enabled: true, from: '#ec4899', to: '#3b82f6', dir: '135deg' } },
        logos: { store: LOGO_BANDEAU, store_en: '', admin: '',
          login: LOGO_BANDEAU, transparent: '', transparent_en: '' },
        clientLogin: { bgFrom: '#1a1a2e', bgTo: '#16213e', textColor: '#ffffff' },
        loginTheme: { bgFrom: '#0f172a', bgMid: '#1e1b4b', logoGradFrom: '#4f46e5',
          logoGradTo: '#7c3aed', btnGradFrom: '#4f46e5', btnGradTo: '#6366f1',
          cardBg: '#1e293b', cardBorder: '#334155', titleColor: '#e2e8f0',
          subtitleColor: '#64748b', subtitleText: 'Panneau d’administration' } },
    } },
    { nom: 'marque onglet logos', id: 'logos', reponses: {
      identite: IDENTITE,
      'config:marque:donnees': { ok: true, peutModifier: true,
        // le JEU de logos (2026-10-18) : la carte « Jeu de logos » se dessine (nouveau en ligne, ancien prêt)
        jeu: 'nouveau', jeux: { nouveau: { store: LOGO_BANDEAU }, ancien: { store: LOGO_BANDEAU } },
        marque: { name: 'SANDRIZA', sub: '', slogan: '', sloganEN: '', letter: 'S',
          gradient: { enabled: false, from: '#ec4899', to: '#3b82f6', dir: '135deg' } },
        logos: { store: '', store_en: '', admin: '', login: '', transparent: '', transparent_en: '' },
        clientLogin: { bgFrom: '#1a1a2e', bgTo: '#16213e', textColor: '#ffffff' },
        loginTheme: { bgFrom: '#0f172a', bgMid: '#1e1b4b', logoGradFrom: '#4f46e5',
          logoGradTo: '#7c3aed', btnGradFrom: '#4f46e5', btnGradTo: '#6366f1',
          cardBg: '#1e293b', cardBorder: '#334155', titleColor: '#e2e8f0',
          subtitleColor: '#64748b', subtitleText: 'Panneau d’administration' } },
    } },
    // (2026-11-06) l onglet Telechargements : les fichiers du logo, en lecture seule (telecharger n ecrit rien)
    { nom: 'marque onglet telechargements', id: 'telechargements', reponses: {
      identite: IDENTITE,
      'config:marque:fichier': { ok: true, nom: 'logo-sandriza-fr.svg', dataUrl: 'data:image/svg+xml;base64,PHN2Zy8+' },
      'config:marque:donnees': { ok: true, peutModifier: false,
        telechargements: [
          { cle: 'svg', titre: 'Vectoriel (SVG)', aide: '', fichiers: [
            { chemin: 'assets/marque/nouveau/svg/logo-sandriza-fr.svg', nom: 'Logo — FR', aide: '', fond: '#f5f2ec', url: LOGO_BANDEAU },
            { chemin: 'assets/marque/nouveau/svg/monogramme-sz-creme.svg', nom: 'Monogramme crème', aide: '', fond: '#1a1a1a', url: LOGO_BANDEAU } ] },
          { cle: 'presentation', titre: 'Présentation', aide: '', fichiers: [
            { chemin: 'assets/marque/nouveau/presentation/diapo-logo-4k-3840x2160-fr.png', nom: 'Diapo 4K — FR', aide: '', fond: '#ffffff', url: LOGO_BANDEAU } ] } ],
        marque: { name: 'SANDRIZA', sub: '', slogan: '', sloganEN: '', letter: 'S',
          gradient: { enabled: false, from: '#ec4899', to: '#3b82f6', dir: '135deg' } },
        logos: { store: '', store_en: '', admin: '', login: '', transparent: '', transparent_en: '' },
        clientLogin: { bgFrom: '#1a1a2e', bgTo: '#16213e', textColor: '#ffffff' },
        loginTheme: { bgFrom: '#0f172a', bgMid: '#1e1b4b', logoGradFrom: '#4f46e5',
          logoGradTo: '#7c3aed', btnGradFrom: '#4f46e5', btnGradTo: '#6366f1',
          cardBg: '#1e293b', cardBorder: '#334155', titleColor: '#e2e8f0',
          subtitleColor: '#64748b', subtitleText: 'Panneau d’administration' } },
    } },
    { nom: 'marque onglet connexion, lecture seule', id: 'connexion', reponses: {
      identite: IDENTITE,
      'config:marque:donnees': { ok: true, peutModifier: false,
        marque: { name: 'SANDRIZA', sub: 'Sous-titre', slogan: '', sloganEN: '', letter: 'S',
          gradient: { enabled: false, from: '#ec4899', to: '#3b82f6', dir: '135deg' } },
        logos: { store: '', store_en: '', admin: '', login: '', transparent: '', transparent_en: '' },
        clientLogin: { bgFrom: '#1a1a2e', bgTo: '#16213e', textColor: '#ffffff' },
        loginTheme: { bgFrom: '#0f172a', bgMid: '#1e1b4b', logoGradFrom: '#4f46e5',
          logoGradTo: '#7c3aed', btnGradFrom: '#4f46e5', btnGradTo: '#6366f1',
          cardBg: '#1e293b', cardBorder: '#334155', titleColor: '#e2e8f0',
          subtitleColor: '#64748b', subtitleText: 'Panneau d’administration' } },
    } },
  ],

  // Configuration — Icônes personnalisées (palier 5, 5e onglet natif).
  'icones.js': [
    { nom: 'icones garnies', reponses: {
      identite: IDENTITE,
      'config:icones:donnees': { ok: true, peutModifier: true, icones: [
        { id: 'ico_1', tag: 'coeur', name: 'Cœur', url: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><path d="M32 56 8 32a13 13 0 0 1 24-16 13 13 0 0 1 24 16z" fill="#c0304a"/></svg>') },
        { id: 'ico_2', tag: 'etoile', name: 'Étoile', url: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><path d="m32 6 8 18 20 2-15 13 5 20-18-11-18 11 5-20L4 26l20-2z" fill="#c9a97e"/></svg>') },
        { id: 'ico_3', tag: 'feu', name: 'Feu', url: '' },
      ] },
    } },
    { nom: 'aucune icone, lecture seule', reponses: {
      identite: IDENTITE,
      'config:icones:donnees': { ok: true, peutModifier: false, icones: [] },
    } },
  ],

  // Configuration — Gestion des taxes (palier 5, 6e onglet natif).
  'taxes.js': [
    { nom: 'taxes avec écarts', id: 'ecarts', reponses: {
      identite: IDENTITE,
      'config:taxes:donnees': { ok: true, peutModifier: true,
        lastReviewed: '2026-08-01', updatedBy: 'Benoit Brousseau',
        provinces: [
          { code: 'QC', nom: 'Québec', composantes: [
            { code: 'GST', name: 'TPS', pct: 5, remitTo: 'ARC' },
            { code: 'QST', name: 'TVQ', pct: 9.975, remitTo: 'RQ' } ] },
          { code: 'ON', nom: 'Ontario', composantes: [
            { code: 'HST', name: 'TVH', pct: 13, remitTo: 'ARC' } ] },
          { code: 'AB', nom: 'Alberta', composantes: [
            { code: 'GST', name: 'TPS', pct: 5, remitTo: 'ARC' } ] },
        ],
        ecarts: [
          { prov: 'ON', code: 'HST', nom: 'TVH', actuel: 13, reference: 13.5 },
          { prov: 'NS', code: 'HST', nom: 'TVH', actuel: null, reference: 14 },
        ] },
    } },
    /* ⚠ LES TREIZE PROVINCES ET TERRITOIRES (2026-09-26) : les autres cas n en ont
       que trois, et une fenetre qui tient avec trois lignes peut deborder avec
       treize — exactement ce que la sonde des debordements doit voir. */
    { nom: 'treize provinces, comparaison ouverte', id: 'ecarts', reponses: {
      identite: IDENTITE,
      'config:taxes:donnees': { ok: true, peutModifier: true,
        lastReviewed: '2026-08-01', updatedBy: 'Benoit Brousseau',
        provinces: [
          { code: 'QC', nom: 'Québec', composantes: [{ code: 'GST', name: 'TPS', pct: 5, remitTo: 'ARC' }, { code: 'QST', name: 'TVQ', pct: 9.975, remitTo: 'RQ' }] },
          { code: 'ON', nom: 'Ontario', composantes: [{ code: 'HST', name: 'TVH', pct: 13, remitTo: 'ARC' }] },
          { code: 'BC', nom: 'Colombie-Britannique', composantes: [{ code: 'GST', name: 'TPS', pct: 5, remitTo: 'ARC' }, { code: 'PST', name: 'TVP', pct: 7, remitTo: 'BC' }] },
          { code: 'AB', nom: 'Alberta', composantes: [{ code: 'GST', name: 'TPS', pct: 5, remitTo: 'ARC' }] },
          { code: 'MB', nom: 'Manitoba', composantes: [{ code: 'GST', name: 'TPS', pct: 5, remitTo: 'ARC' }, { code: 'PST', name: 'TVD', pct: 7, remitTo: 'MB' }] },
          { code: 'SK', nom: 'Saskatchewan', composantes: [{ code: 'GST', name: 'TPS', pct: 5, remitTo: 'ARC' }, { code: 'PST', name: 'TVP', pct: 6, remitTo: 'SK' }] },
          { code: 'NS', nom: 'Nouvelle-Écosse', composantes: [{ code: 'HST', name: 'TVH', pct: 14, remitTo: 'ARC' }] },
          { code: 'NB', nom: 'Nouveau-Brunswick', composantes: [{ code: 'HST', name: 'TVH', pct: 15, remitTo: 'ARC' }] },
          { code: 'NL', nom: 'Terre-Neuve-et-Labrador', composantes: [{ code: 'HST', name: 'TVH', pct: 15, remitTo: 'ARC' }] },
          { code: 'PE', nom: 'Île-du-Prince-Édouard', composantes: [{ code: 'HST', name: 'TVH', pct: 15, remitTo: 'ARC' }] },
          { code: 'NT', nom: 'Territoires du Nord-Ouest', composantes: [{ code: 'GST', name: 'TPS', pct: 5, remitTo: 'ARC' }] },
          { code: 'NU', nom: 'Nunavut', composantes: [{ code: 'GST', name: 'TPS', pct: 5, remitTo: 'ARC' }] },
          { code: 'YT', nom: 'Yukon', composantes: [{ code: 'GST', name: 'TPS', pct: 5, remitTo: 'ARC' }] },
        ],
        ecarts: [
          { prov: 'ON', code: 'HST', nom: 'TVH', actuel: 13, reference: 13.5 },
          { prov: 'NS', code: 'HST', nom: 'TVH', actuel: null, reference: 14 },
        ] },
    } },
    { nom: 'taxes sans écart, lecture seule', reponses: {
      identite: IDENTITE,
      'config:taxes:donnees': { ok: true, peutModifier: false,
        lastReviewed: '2026-08-10', updatedBy: '',
        provinces: [{ code: 'QC', nom: 'Québec', composantes: [
          { code: 'GST', name: 'TPS', pct: 5, remitTo: 'ARC' } ] }],
        ecarts: [] },
    } },
  ],

  // Configuration — Paiements Square (palier 5, 7e onglet natif).
  // ⚠ Le jeton n'apparaît JAMAIS dans un jeu d'essai : le cœur n'en rend que
  // l'existence et les 4 derniers caractères. Un jeu qui porterait un jeton
  // entier signalerait que la fenêtre en attend un.
  'paiements-config.js': [
    { nom: 'production, jeton en place', reponses: {
      identite: IDENTITE,
      'config:paiements:donnees': { ok: true, peutModifier: true, mode: 'production',
        sandbox:    { appId: 'sq0idb-abc', locId: 'LSANDBOX1', jeton: { defini: true, fin: '9f2c' } },
        production: { appId: 'sq0idp-xyz', locId: 'LPROD1',    jeton: { defini: true, fin: 'a41d' } },
        hebergee: true, afterpay: false, applepay: true, express: false },
      // forme de _sqTesterCoeur (payments.js) : { ok, emplacements: [{ id, nom }] }
      'config:paiements:tester': { ok: true, emplacements: [{ id: 'LPROD1', nom: 'Boutique Sandriza' }] },
    } },
    { nom: 'bac à sable sans jeton, lecture seule', reponses: {
      identite: IDENTITE,
      'config:paiements:donnees': { ok: true, peutModifier: false, mode: 'sandbox',
        sandbox:    { appId: '', locId: '', jeton: { defini: false, fin: '' } },
        production: { appId: '', locId: '', jeton: { defini: false, fin: '' } },
        hebergee: false, afterpay: false, applepay: false, express: false },
      'config:paiements:tester': { ok: false, motif: 'sans_jeton' },
    } },
  ],

  // Configuration — Clés API (palier 5, dernier onglet de « Paiement & taxes »).
  // ⚠ AUCUNE CLÉ n'apparaît dans un jeu d'essai : le cœur ne rend que l'existence
  // et les 4 derniers caractères. Un jeu qui porterait une clé entière signalerait
  // que la fenêtre en attend une. Le solde fal.ai, lui, n'est PAS un secret.
  'cles.js': [
    { nom: 'clés en place, solde saisi', reponses: {
      identite: IDENTITE,
      'config:cles:donnees': { ok: true, peutModifier: true,
        fal:              { defini: true,  fin: '9a2c' },
        photoroom:        { defini: true,  fin: '4b1f' },
        photoroomSandbox: { defini: false, fin: '' },
        groq:             { defini: true,  fin: 'k3xz' },
        resend:           { defini: true,  fin: 'r7q0' },
        hf:               { defini: false, fin: '' },
        falSolde: '25.00', falSoldeMaj: '2026-08-05T14:12:00.000Z' },
    } },
    { nom: 'aucune clé, lecture seule', reponses: {
      identite: IDENTITE,
      'config:cles:donnees': { ok: true, peutModifier: false,
        fal:              { defini: false, fin: '' },
        photoroom:        { defini: false, fin: '' },
        photoroomSandbox: { defini: false, fin: '' },
        groq:             { defini: false, fin: '' },
        resend:           { defini: false, fin: '' },
        hf:               { defini: false, fin: '' },
        falSolde: '', falSoldeMaj: '' },
    } },
  ],

  // Studio virtuel (palier 5, chantier #14). La fenêtre se dessine à partir des
  // AMBIANCES (studio:presets), puis lit le compte de crédits. Aucune image ni
  // clé dans le jeu d'essai : le traitement ne part qu'au clic (hors portée du
  // contrôle, qui n'exécute que le rendu au chargement).
  // Configuration de la livraison (palier 5, famille Livraison). Pas de secret.
  /* ⚠ DEUX CAS : international ALLUMÉ (le tableau des pays se dessine) et ÉTEINT
     (il ne doit rien y avoir). Un seul jeu n'aurait éprouvé qu'une des deux
     branches — or c'est justement la disparition complète qui a été exigée. */
  'livraison.js': (() => {
    /* Forme du 2026-10-02 : tous les pays desservis sauf les exclusions (FR exclu,
       Alaska exclu), plus de colonne « inscrit ». */
    const PAYS = { ok: true, peutModifier: true, international: true, nbLivres: 3,
      pays: [
        { code: 'US', nom: 'États-Unis', etats: [{ code: 'NY', name: 'New York', livre: true }, { code: 'AK', name: 'Alaska', livre: false }], livre: true },
        { code: 'FR', nom: 'France', etats: [], livre: false },
        { code: 'DE', nom: 'Allemagne', etats: [], livre: true },
        { code: 'JP', nom: 'Japon', etats: [], livre: true },
      ] };
    return [
      {
        nom: 'international allume',
        id: '',
        reponses: {
          identite: IDENTITE,
          'config:livraison:donnees': { ok: true, peutModifier: true, international: true,
            shippingCost: 14.99, freeThreshold: 150, priorityCost: 9.99 },
          'config:pays:donnees': PAYS,
          'config:pays:relire': PAYS,
          'config:pays:exclure': PAYS,
        },
      },
      {
        nom: 'international eteint',
        id: 'canada',
        reponses: {
          identite: IDENTITE,
          'config:livraison:donnees': { ok: true, peutModifier: true, international: false,
            shippingCost: 14.99, freeThreshold: 150, priorityCost: 0,
            poidsCategories: [
              { cle: 'robes', libelle: 'Robes', kg: 0.45, produits: 18, sansPoids: 3 },
              { cle: 'hauts', libelle: 'Hauts & Blouses', kg: 0.25, produits: 22, sansPoids: 0 },
              { cle: 'pantalons', libelle: 'Pantalons & Jeans', kg: null, produits: 9, sansPoids: 2 },
              { cle: 'jupes', libelle: 'Jupes', kg: 0.3, produits: 7, sansPoids: 0 },
              { cle: 'manteaux', libelle: 'Manteaux & Vestes', kg: 1.2, produits: 6, sansPoids: 1 },
              { cle: 'chaussures', libelle: 'Chaussures', kg: 1.1, produits: 11, sansPoids: 4 },
              { cle: 'accessoires', libelle: 'Accessoires', kg: 0.15, produits: 0, sansPoids: 0 },
            ] },
        },
      },
    ];
  })(),

  // Configuration des retours (palier 5, famille Configuration). Pas de secret.
  'config-retours.js': {
    identite: IDENTITE,
    'config:retours:donnees': { ok: true, peutModifier: true, configuree: true,
      name: 'SANDRIZA', street: '123 rue Principale', city: 'Montréal', province: 'QC',
      postal: 'H2X 1Y4', country: 'Canada', windowDays: 30, halfDays: 15, splitRefundEnabled: true, ajustementSeuil: 3, bonusCreditPct: 10 },
  },

  // La cabine d'essayage (2026-10-30) : ouverte, types, superpositions, fond par défaut et un fond programmé.
  'config-cabine.js': {
    identite: IDENTITE,
    'cabine:reglages': { ok: true, ouverte: true, version: 'm1', peutModifier: true, reglages: {
      types: ['t-shirt', 'chandail', 'cardigan', 'veston'], superpositions: [['t-shirt', 'veston'], ['chandail', 'cardigan']],
      fond: 'studio', fonds: [{ nom: 'Été', image: 'https://photos.sandriza.com/divers/ete.webp', debut: '06-21', fin: '08-31', promo: false }],
      fondActif: 'studio', fondsPrets: [{ nom: 'Été · plage', image: 'cabine/fonds/ete.webp' }, { nom: 'Hiver · neige', image: 'cabine/fonds/hiver.webp' }] },
      origine: 'https://www.sandriza.com' },
    'cabine:articles': { ok: true, prets: 2, total: 3, lignes: [
      { id: 'p1', nom: 'gilet bleu', categorie: 'hauts', image: '', etat: '6', angles: 6, type: 'chandail' },
      { id: 'p2', nom: 'Chemise Walla', categorie: 'hauts', image: '', etat: 'fd', angles: 2, type: 'veston' },
      { id: 'p3', nom: 'Robe Aurore', categorie: 'robes', image: '', etat: 'non', angles: 0, type: '' }] },
  },

  // Configuration de la navigation (palier 5, famille Configuration). Pas de secret.
  'config-navigation.js': {
    identite: IDENTITE,
    'config:nav:donnees': { ok: true, peutModifier: true,
      items: [
        { id: 'home', label: 'Accueil', href: '#home', fixed: true, visible: true, children: [] },
        { id: 'robes', label: 'Robes', href: '#shop?cat=robes', fixed: true, visible: true,
          children: [ { id: 'ch1', label: 'Robes longues', href: '#shop?cat=robes&sub=longues', visible: true } ] },
        { id: 'custom_1', label: 'Soldes', href: '#shop?sale=1', fixed: false, visible: true, children: [] },
      ],
      categories: [ { key: 'robes', label: 'Robes' }, { key: 'hauts', label: 'Hauts & Blouses' } ],
      collections: [ { id: 'col1', name: 'Été 2026' } ] },
  },

  // Automatisations (palier 5, famille Communications). Pas de secret.
  // libellés recopiés de admin.js (_AUTOMATION_JOBS : name, schedule, desc, recommendation ; _STATS_METRICS[…].label)
  'automations.js': {
    identite: IDENTITE,
    'config:automations:donnees': { ok: true, peutModifier: true,
      jobs: [
        { key: 'stats', name: 'Statistiques quotidiennes', icon: '📊', schedule: 'Une fois par jour',
          desc: "Commandes d'hier, revenu brut, variantes à réapprovisionner et retours en attente.", recommendation: 'Une fois par jour, idéalement en soirée pour couvrir toute la journée précédente.',
          recipient: 'single', url: 'https://www.sandriza.com/cron-daily-stats.php?token=abc123', email: 'admin@ex.com' },
        { key: 'delivery', name: 'Suivi de livraison automatique', icon: '📦', schedule: 'Aux 30 minutes',
          desc: "Vérifie le statut auprès du transporteur et confirme la livraison au client dès qu'elle est détectée.", recommendation: 'Aux 30 minutes, pour détecter rapidement une livraison confirmée par le transporteur.',
          recipient: 'perCustomer', url: 'https://www.sandriza.com/cron-check-deliveries.php?token=def456', email: '' },
      ],
      statsMetrics: [ { key: 'orders', label: 'Commandes', actif: true }, { key: 'revenue', label: 'Revenu brut', actif: false } ] },
  },

  // Transporteurs (palier 5, famille Livraison). ⚠ Aucun secret entier dans le
  // jeu d'essai : le cœur ne rend que { defini, fin }. Deux cas : chargé, et le
  // filet « identifiants non chargés » (charge:false → avertissement + Réessayer).
  'transporteurs.js': [
    { nom: 'chargé, identifiants en place', reponses: {
      identite: IDENTITE,
      'config:transporteurs:donnees': { ok: true, charge: true, raison: '', peutModifier: true,
        mapbox: 'pk.abc123',
        // ⚠ L ETAT REEL DU 2026-10-04 : FedEx actif mais refuse a la cotation
        // (identifiants d essai), Postes Canada qui cote. Forme : tarifs-livraison.php « etat ».
        cotation: {
          'postes-canada': { actif: true, mode: 'production', ok: true, au: '2026-10-04T19:55:31Z' },
          fedex: { actif: true, mode: 'sandbox', ok: false, code: 403, au: '2026-10-04T19:55:32Z',
            message: 'cotation refusée : FORBIDDEN.ERROR — We could not authorize your credentials. Please check your permissions and try again.' },
        },
        carriers: {
          'postes-canada': { enabled: true, cle: { defini: true, fin: '7a2c' },
            customerNumber: '2004381', contractId: '42708517', mode: 'production',
            originName: 'SANDRIZA', originPhone: '5140000000', originAddress: '123 rue Sainte-Catherine',
            originCity: 'Montréal', originProvince: 'QC', originPostal: 'H2X1K4' },
          purolator: { enabled: false, apiUsername: 'boutique', motDePasse: { defini: true, fin: 'k9f1' }, accountNumber: '12345678' },
          fedex: { enabled: true, clientId: 'l7xxABCD', clientSecret: { defini: true, fin: 'z0p2' }, accountNumber: '987654321', mode: 'production' },
          ups: { enabled: false, clientId: '', clientSecret: { defini: false, fin: '' }, accountNumber: '' },
          canpar: { enabled: false, apiUsername: '', motDePasse: { defini: false, fin: '' }, accountNumber: '' },
        } },
    } },
    { nom: 'identifiants non chargés (filet)', reponses: {
      identite: IDENTITE,
      'config:transporteurs:donnees': { ok: true, charge: false,
        raison: 'votre session du personnel a expiré — reconnectez-vous', peutModifier: true, mapbox: '',
        carriers: {
          'postes-canada': { enabled: true, cle: { defini: false, fin: '' }, customerNumber: '2004381',
            contractId: '42708517', mode: 'production', originName: 'SANDRIZA', originPhone: '', originAddress: '',
            originCity: 'Montréal', originProvince: 'QC', originPostal: '' },
          purolator: { enabled: false, apiUsername: '', motDePasse: { defini: false, fin: '' }, accountNumber: '' },
          fedex: { enabled: false, clientId: '', clientSecret: { defini: false, fin: '' }, accountNumber: '', mode: 'sandbox' },
          ups: { enabled: false, clientId: '', clientSecret: { defini: false, fin: '' }, accountNumber: '' },
          canpar: { enabled: false, apiUsername: '', motDePasse: { defini: false, fin: '' }, accountNumber: '' },
        } },
    } },
  ],

  // Téléphonie (palier 5, famille Communications). ⚠ Aucun secret entier : le
  // cœur ne rend que les booléens hasAccountSid / hasAuthToken. Deux états : garni
  // et modifiable (bandeau + boîtes relayés par tel:resume), et lecture seule.
  'telephonie.js': (() => {
    const CFG = {
      enabled: true, twilioNumber: '+15145550123', langMode: 'select',
      voiceFr: 'Polly.Gabrielle-Neural', voiceEn: 'Polly.Joanna-Neural',
      hasAccountSid: true, hasAuthToken: true,
      greeting: { fr: 'Bonjour et merci d’avoir appelé SANDRIZA.', en: 'Hello and thank you for calling SANDRIZA.' },
      greetingPause: 5, menuTimeout: 10,
      noInputMessage: { fr: 'Merci, au revoir !', en: 'Thank you, goodbye!' },
      defaultAction: 'menu',
      menu: [
        { digit: '1', label: 'Ventes', labelEN: 'Sales', action: 'forward', number: '+15145550100', message: {} },
        { digit: '2', label: 'Heures', labelEN: 'Hours', action: 'message',
          number: '', message: { fr: 'Nous sommes ouverts du lundi au vendredi.', en: 'We are open Monday to Friday.' } },
      ],
      forward: { numbers: ['+15145550100', '+15145550101'], timeout: 20, strategy: 'simul', callerIdMode: 'business', noForwardAck: false },
      hoursRouting: { useHours: true, closedMessage: { fr: 'Nos bureaux sont fermés.', en: 'Our offices are closed.' } },
      voicemailEmail: 'standard@sandriza.com',
      voicemailPrompt: { fr: 'Laissez votre message après le bip.', en: 'Leave your message after the tone.' },
      voicemailPromptClosed: { fr: '', en: '' },
      sms: { enabled: true, autoReply: { fr: 'Merci, nous répondrons bientôt.', en: 'Thanks, we will reply soon.' }, notifyEmail: 'sms@sandriza.com' },
      queue: { enabled: true, maxWaitSec: 180, firstRingDelaySec: 30, dialTimeout: 15,
        holdMusicUrl: '', announcePosition: true, vmDigit: '9',
        waitMessage: { fr: 'Merci de patienter.', en: 'Please hold.' } },
    };
    const DONNEES = (peut) => ({ ok: true, peutModifier: peut, cfg: CFG,
      webhookVoice: 'https://adm.sandriza.com/twilio-voice.php', webhookSms: 'https://adm.sandriza.com/twilio-sms.php' });
    const RESUME = { ok: true, balance: { balance: '18.42', currency: 'USD' }, queueWaiting: 1,
      calls: [{ from: '+14185550199', direction: 'inbound', status: 'completed', duration: '184', startTime: '2026-08-11T14:22:03Z' }],
      voicemails: [{ id: 'vm1', from: '+14185550199', duration: '22', date: '2026-08-11T14:22:03Z', read: false, emailed: true }],
      sms: [{ id: 's1', direction: 'inbound', from: '+15145550142', body: 'Bonjour, êtes-vous ouverts demain ?', date: '2026-08-11T09:01:44Z', read: false }] };
    return [
      { nom: 'garni, modifiable', reponses: { identite: IDENTITE,
        'config:telephonie:donnees': DONNEES(true), 'tel:resume': RESUME } },
      { nom: 'lecture seule', reponses: { identite: IDENTITE,
        'config:telephonie:donnees': DONNEES(false), 'tel:resume': RESUME } },
    ];
  })(),

  // Pages du site (palier 5, #5, étape 5a). Éditeurs structurés. Deux états :
  // modifiable (avec données) et lecture seule.
  'pages.js': (function(){
    var donnees = {
      ok: true, peutModifier: true, peutAjouter: true, peutSupprimer: true,
      faq: { title: 'Foire aux questions', subtitle: 'Vos réponses', items: [ { id: 'f1', q: 'Livrez-vous au Québec ?', a: 'Oui, partout.' } ] },
      contact: { title: 'Contactez-nous', subtitle: '', email: 'info@sandriza.com', phone: '(418) 555-1234', address: 'Québec', hours: 'Lun–Ven 9h–17h', intro: '' },
      sizesPage: { title: 'Guide des Tailles', subtitle: '', intro: 'Mesures à plat.' },
      sizeGuides: [ { id: 'g1', name: 'Robes', nameEN: 'Dresses', headers: ['Taille','Buste'], rows: [ ['S','86'], ['M','92'] ] } ],
      vedette: [ { label: 'Meilleures ventes', href: '#shop?cat=robes' } ],
      footer: { faq: true, contact: true, retours: true, tailles: false },
      contactNouveaux: 2, contactTotal: 5,
      customPages: [ { id: 'c1', slug: 'a-propos', title: 'À propos', footerVisible: true, protege: false }, { id: 'c2', slug: 'confidentialite', title: 'Confidentialité', footerVisible: true, protege: true } ],
      // ── Étape 5b : les trois politiques et les variables insérables ────────
      // ⚠ Le contenu d'essai porte EXPRÈS un titre, une liste, un tableau et un
      // jeton de variable : ce sont les quatre formes que l'éditeur doit savoir
      // reprendre sans les abîmer. Un contenu réduit à un paragraphe ne prouve
      // rien — c'est en relisant du HTML déjà riche qu'un éditeur se casse.
      politiques: {
        returns: { title: 'Politique de retour', subtitle: 'Votre satisfaction d’abord',
          content: '<h3>Délai</h3><p>Vous avez <span class="re-var-token" contenteditable="false" data-var="{{JOURS_RETOUR}}">{{JOURS_RETOUR}}</span> jours.</p><ul><li>Non porté</li><li>Étiquettes en place</li></ul>' },
        shipping: { title: 'Expédition & Livraison', subtitle: 'Ce qu’il faut savoir',
          content: '<h3>Frais</h3><table style="width:100%;border-collapse:collapse"><thead><tr><th>Zone</th><th>Prix</th></tr></thead><tbody><tr><td>Québec</td><td>9,95 $</td></tr></tbody></table>' },
        promocodes: { title: 'Conditions des codes promotionnels', subtitle: '',
          content: '<p>Un seul code par commande chez <span class="re-var-token" contenteditable="false" data-var="{{MARQUE}}">{{MARQUE}}</span>.</p>' }
      },
      variables: [
        { groupe: 'Liens — Pages', vars: [ { code: '{{BOUTIQUE}}', desc: 'Lien vers la boutique' }, { code: '{{CONTACT}}', desc: 'Page Contact' } ] },
        { groupe: 'Infos boutique', vars: [ { code: '{{MARQUE}}', desc: 'Nom de la marque' }, { code: '{{JOURS_RETOUR}}', desc: 'Nombre de jours autorisés pour un retour' } /* libellé recopié de admin.js (_politiqueVariables) */ ] }
      ]
    };
    // ⚠ UN CAS PAR ÉTAT D'OUVERTURE. Les deux premiers ouvrent sur la LISTE.
    // L'onglet des politiques s'atteint par `id` — PAS par un clic simulé : le
    // DOM du banc est factice, un clic n'y navigue nulle part, et l'éditeur
    // riche ne serait jamais dessiné, donc jamais éprouvé.
    var ro = { peutModifier: false, peutAjouter: false, peutSupprimer: false };
    return [
      { nom: 'modifiable (données)', reponses: { identite: IDENTITE, 'pages:donnees': donnees } },
      { nom: 'lecture seule', reponses: { identite: IDENTITE, 'pages:donnees': Object.assign({}, donnees, ro) } },
      { nom: 'politiques — éditeur riche', id: 'retours',
        reponses: { identite: IDENTITE, 'pages:donnees': donnees,
          'pages:politique:apercu': { ok: true, html: '<h3>Délai</h3><p>Vous avez 30 jours.</p>' },
          'pages:politique:ecrire': { ok: true, section: 'returns', politique: { title: 'Politique de retour', subtitle: 'Votre satisfaction d’abord', content: '<p>Enregistré.</p>' } } } },
      { nom: 'politiques — lecture seule', id: 'retours',
        reponses: { identite: IDENTITE, 'pages:donnees': Object.assign({}, donnees, ro) } },
      { nom: 'politiques — échec du dépôt des images', id: 'retours',
        reponses: { identite: IDENTITE, 'pages:donnees': donnees,
          'pages:politique:ecrire': { ok: false, motif: 'echec', detail: 'Dépôt des images impossible — rien n’a été enregistré.' } } },
      // ── Étape 5c : le contenu des pages personnalisées, MÊME éditeur riche ────
      // ⚠ L'éditeur s'ouvre par un CLIC dans la liste. Le DOM du banc étant
      // factice, on l'atteint par l'id d'ouverture — 'custom-nouvelle' (création)
      // et 'custom-<id>' (modification, qui lit d'abord la page). Sans ces deux
      // cas, l'éditeur des pages perso ne serait jamais dessiné, donc jamais
      // éprouvé — exactement l'angle mort que ce banc existe pour éviter.
      { nom: 'page perso — nouvelle', id: 'custom-nouvelle',
        /* ⚠ CE SCÉNARIO OUVRE UNE SURCOUCHE, DONC TOUT LE FOND EST ESTOMPÉ ET
           EXEMPTÉ : le relevé de contraste n’y juge qu’une poignée de textes. Si la
           surcouche cessait de s’ouvrir, le rendu resterait maigre — et VERT. C’est
           exactement « un écran non regardé qui se lit comme un écran propre ». */
        exige: ['Nouvelle page'],
        reponses: { identite: IDENTITE, 'pages:donnees': donnees,
          'pages:custom:ecrire': { ok: true, id: 'cp_new', content: '<p>Bonjour</p>',
            page: { id: 'cp_new', slug: 'ma-page', title: 'Ma page', subtitle: '', footerLabel: 'Ma page', footerVisible: false, content: '<p>Bonjour</p>', protege: false },
            customPages: donnees.customPages.concat([{ id: 'cp_new', slug: 'ma-page', title: 'Ma page', footerVisible: false, protege: false }]) } } },
      { nom: 'page perso — modifier', id: 'custom-c1',
        /* ⚠ CE SCÉNARIO OUVRE UNE SURCOUCHE, DONC TOUT LE FOND EST ESTOMPÉ ET
           EXEMPTÉ : le relevé de contraste n’y juge qu’une poignée de textes. Si la
           surcouche cessait de s’ouvrir, le rendu resterait maigre — et VERT. C’est
           exactement « un écran non regardé qui se lit comme un écran propre ». */
        exige: ['Modifier — À propos'],
        reponses: { identite: IDENTITE, 'pages:donnees': donnees,
          'pages:custom:donnees': { ok: true, page: { id: 'c1', slug: 'a-propos', title: 'À propos', subtitle: 'Notre histoire', footerLabel: 'À propos', footerVisible: true,
            content: '<h3>Titre</h3><p>Un mot chez <span class="re-var-token" contenteditable="false" data-var="{{MARQUE}}">{{MARQUE}}</span>.</p><ul><li>Un</li><li>Deux</li></ul>', protege: false } },
          'pages:custom:ecrire': { ok: true, id: 'c1', content: '<h3>Titre</h3><p>Enregistré.</p>',
            page: { id: 'c1', slug: 'a-propos', title: 'À propos', subtitle: 'Notre histoire', footerLabel: 'À propos', footerVisible: true, content: '<h3>Titre</h3><p>Enregistré.</p>', protege: false },
            customPages: donnees.customPages } } },
      { nom: 'page perso — lecture seule', id: 'custom-c1',
        /* ⚠ CE SCÉNARIO OUVRE UNE SURCOUCHE, DONC TOUT LE FOND EST ESTOMPÉ ET
           EXEMPTÉ : le relevé de contraste n’y juge qu’une poignée de textes. Si la
           surcouche cessait de s’ouvrir, le rendu resterait maigre — et VERT. C’est
           exactement « un écran non regardé qui se lit comme un écran propre ». */
        exige: ['Modifier — À propos'],
        reponses: { identite: IDENTITE, 'pages:donnees': Object.assign({}, donnees, ro),
          'pages:custom:donnees': { ok: true, page: { id: 'c1', slug: 'a-propos', title: 'À propos', subtitle: '', footerLabel: 'À propos', footerVisible: true, content: '<p>Texte.</p>', protege: false } } } }
    ];
  })(),

  // Accès Utilisateurs / Sécurité (palier 5, #6 Lot A). DEUX onglets, DEUX cas
  // d'ouverture (le clic ne navigue pas sur le DOM factice du banc) : 'securite'
  // (les 4 blocs de réglages) et 'users' (la liste en lecture). Un contenu d'essai
  // riche : deux comptes, l'un superadmin/MFA, l'autre admin exempté.
  // rôles, groupes de permissions et questions recopiés de staff.js (ROLES, _SEC_PERM_GROUPS, PERMISSION_DEFS, SECURITY_QUESTIONS)
  'securite.js': (function(){
    var donnees = {
      ok: true, peutModifier: true,
      pwPolicy: { expiryEnabled: true, expiryDays: 60, historyCount: 5, minLength: 8, requireUpper: true, requireNumber: true, requireSpecial: true, changeRateEnabled: true, changeRateCount: 3, changeRateHours: 24, changeLockHours: 24, changeLockNotifyEmail: '' },
      inactivity: { staffEnabled: true, staffDays: 180, custEnabled: true, custDays: 730, idleWarnMin: 15, idleLogoutSec: 60, idleMaxMin: 60 },
      geo: { enabled: false, allowedCountries: ['CA'], ipExceptions: ['203.0.113.7'], exemptStaffIds: ['s1'] },
      stats: { total: 2, actifs: 2, mfa: 1 },
      comptes: [
        { id: 's1', nom: 'Bob Brousseau', username: 'brousseau', email: 'bob@sandriza.com', role: 'superadmin', roleLabel: 'Administrateur général', roleColor: '#dc2626', roleIcon: '👑', active: true, mfaEnabled: true, requireMfaSetup: false, mfaExempt: false, estSuper: true, estMoi: true, derniereConnexion: '2026-08-13T12:00:00Z', nbConnexions: 42 },
        { id: 's2', nom: 'Marie Tremblay', username: 'marie', email: 'marie@sandriza.com', role: 'admin', roleLabel: 'Administrateur', roleColor: '#7c3aed', roleIcon: '🛡', active: true, mfaEnabled: false, requireMfaSetup: false, mfaExempt: true, estSuper: false, estMoi: false, derniereConnexion: '', nbConnexions: 0 }
      ]
    };
    var ro = { peutModifier: false };
    return [
      { nom: 'liste des comptes', reponses: { identite: IDENTITE, 'securite:donnees': donnees,
        'securite:pwpolicy:ecrire': { ok: true, pwPolicy: donnees.pwPolicy },
        'securite:inactivite:ecrire': { ok: true, inactivity: donnees.inactivity },
        'securite:geo:ecrire': { ok: true, geo: donnees.geo },
        'securite:geo:malocalisation': { ok: true, ip: '203.0.113.7', cc: 'CA', pays: 'Canada', drapeau: '🇨🇦' } } },
      { nom: 'recherche vide', id: '', reponses: { identite: IDENTITE, 'securite:donnees': donnees } },
      { nom: 'lecture seule', reponses: { identite: IDENTITE, 'securite:donnees': Object.assign({}, donnees, ro) } },
      // Lot B1 : éditeur de compte. Atteint par l'id d'ouverture ('user-new' /
      // 'user-<id>'), le clic ne navigue pas sur le DOM factice du banc.
      (function(){
        var form = {
          ok: true, mode: 'create',
          roles: [ { key: 'admin', label: 'Administrateur', icon: '🛡', permissions: ['dashboard:view','orders:view','orders:edit'] }, { key: 'superadmin', label: 'Administrateur général', icon: '👑', permissions: [] } ],
          permModel: [
            { label: '🛍 Boutique', modules: [ { key: 'dashboard', label: 'Tableau de bord', actions: ['view'] }, { key: 'orders', label: 'Commandes', actions: ['view','add','edit','delete'] } ] },
            { label: '🔐 Système', modules: [ { key: 'staff', label: 'Personnel et journaux', actions: ['view','add','edit','delete'] } ] }
          ],
          actions: ['view','add','edit','delete'], actionLabels: { view: 'Voir', add: 'Ajouter', edit: 'Modifier', delete: 'Supprimer' },
          questions: ['Dans quelle ville êtes-vous né(e) ?', 'Quel était le nom de votre premier animal de compagnie ?'],
          compte: { role: 'admin', active: true, effectivePerms: ['dashboard:view','orders:view'] }
        };
        return { nom: 'compte — nouveau', id: 'user-new',
          reponses: { identite: IDENTITE, 'securite:donnees': donnees, 'securite:form': form,
            'securite:compte:ecrire': { ok: true, id: 'nouv', mode: 'create', tempPassword: 'AB12-CD34-EF56', courriel: 'nouveau@sandriza.com', courrielEnvoye: true } } };
      })(),
      { nom: 'compte — modifier', id: 'user-s2',
        reponses: { identite: IDENTITE, 'securite:donnees': donnees,
          'securite:form': { ok: true, mode: 'edit',
            roles: [ { key: 'admin', label: 'Administrateur', icon: '🛡', permissions: ['dashboard:view'] } ],
            permModel: [ { label: '🛍 Boutique', modules: [ { key: 'dashboard', label: 'Tableau de bord', actions: ['view'] } ] } ],
            actions: ['view','add','edit','delete'], actionLabels: { view: 'Voir', add: 'Ajouter', edit: 'Modifier', delete: 'Supprimer' },
            questions: ['Dans quelle ville êtes-vous né(e) ?', 'Quel était le nom de votre premier animal de compagnie ?'],
            compte: { id: 's2', firstName: 'Marie', lastName: 'Tremblay', username: 'marie', email: 'marie@sandriza.com', role: 'admin', active: true, requireMfaSetup: false, mfaExempt: true, mfaEnabled: false, estSuper: false, securityQ1: 'Dans quelle ville êtes-vous né(e) ?', securityQ2: '', securityAnswersSet: true, effectivePerms: ['dashboard:view'] } },
          'securite:compte:ecrire': { ok: true, id: 's2', mode: 'edit' },
          'securite:compte:supprimer': { ok: true },
          'securite:compte:invitation': { ok: true, email: 'marie@sandriza.com' } } },
      // Lot B2 : MFA. Deux modales selon l'état — activée (gérer/exempter/désactiver)
      // ou à activer (QR + clé + code). Atteintes par l'id d'ouverture 'mfa-<id>'.
      { nom: 'MFA — activé (gérer)', id: 'mfa-s1',
        reponses: { identite: IDENTITE, 'securite:donnees': donnees,
          'securite:mfa:etat': { ok: true, nom: 'Bob Brousseau', mfaEnabled: true, mfaExempt: false, mfaReinit: false, soi: true },
          'securite:mfa:exempter': { ok: true, mfaExempt: true },
          'securite:mfa:desactiver': { ok: true } } },
      // 2026-09-29 : un AUTRE compte — la case « refaire l'enrôlement » cochée,
      // et le bouton « Fermer ses sessions » (absent sur son propre compte).
      { nom: 'MFA — enrôlement à refaire, sessions', id: 'mfa-s2b',
        reponses: { identite: IDENTITE, 'securite:donnees': donnees,
          'securite:mfa:etat': { ok: true, nom: 'Marie Tremblay', mfaEnabled: true, mfaExempt: false, mfaReinit: true, soi: false,
            cles: [{ id: 'k1', nom: 'Poste de la boutique', creeLe: '2026-09-20T14:02:00Z', vuLe: '2026-09-28T09:15:00Z' }], cleProposee: true },
          'securite:mfa:clesRetirer': { ok: true },
          'securite:mfa:cleReproposer': { ok: true },
          'securite:mfa:exempter': { ok: true, mfaExempt: false },
          'securite:mfa:reinit': { ok: true, mfaReinit: false, exempt: false },
          'securite:mfa:sessions': { ok: true, nom: 'Marie Tremblay' },
          'securite:mfa:desactiver': { ok: true } } },
      { nom: 'MFA — à activer (QR)', id: 'mfa-s2',
        reponses: { identite: IDENTITE, 'securite:donnees': donnees,
          'securite:mfa:etat': { ok: true, nom: 'Marie Tremblay', mfaEnabled: false, mfaExempt: true },
          'securite:mfa:init': { ok: true, nom: 'Marie Tremblay', secret: 'ABCDEFGHIJKLMNOP', secretGroupe: 'ABCD EFGH IJKL MNOP', qrSvg: '<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 33 33\"><rect width=\"33\" height=\"33\" fill=\"#fff\"/><path d=\"M4 4h7v1h-7z\" fill=\"#000\"/></svg>', mfaExempt: true },
          'securite:mfa:confirmer': { ok: true } } }
    ];
  })(),

  // Sauvegarde & restauration (#27). Trois surcouches à confirmation écrite, plus
  // le registre VIDE et le cas LECTURE SEULE (un compte du personnel qui n'est pas
  // administrateur général ne doit voir aucun bouton destructeur — même si c'est
  // désormais le SERVEUR qui protège, pas l'écran).
  'sauvegarde.js': (function(){
    var liste = [
      { id: 'bk_2026-08-13T00-12-00', encKey: 'backups/2026-08/bk_2026-08-13T00-12-00.enc',
        createdAt: '2026-08-13T00:12:00Z', commit: '8194189abc', note: 'avant 2.75.0',
        r2Objects: 4128, blobBytes: 18234567, taille: '17,4 Mo', quand: '13 août 2026, 00:12',
        total: 9421, produits: 312, commandes: 1840, factures: 1802 },
      { id: 'bk_2026-07-31T03-00-00', encKey: 'backups/2026-07/bk_2026-07-31T03-00-00.enc',
        createdAt: '2026-07-31T03:00:00Z', commit: 'd7b73ac001', note: '',
        r2Objects: 3990, blobBytes: 17110022, taille: '16,3 Mo', quand: '31 juillet 2026, 03:00',
        total: 9012, produits: 305, commandes: 1701, factures: 1664 }
    ];
    var donnees = { ok: true, estSuper: true, peutEcrire: true, retentionMois: 12, sauvegardes: liste };
    var vide = { ok: true, estSuper: true, peutEcrire: true, retentionMois: 12, sauvegardes: [] };
    var ro = { estSuper: false, peutEcrire: false };
    return [
      { nom: 'liste', reponses: { identite: IDENTITE, 'sauvegarde:donnees': donnees,
        'sauvegarde:telecharger': { ok: true, nom: 'bk_2026-08-13T00-12-00.enc' } } },
      { nom: 'aucune sauvegarde', reponses: { identite: IDENTITE, 'sauvegarde:donnees': vide } },
      { nom: 'lecture seule (pas administrateur général)', reponses: { identite: IDENTITE,
        'sauvegarde:donnees': Object.assign({}, donnees, ro) } },
      { nom: 'créer', id: 'creer', reponses: { identite: IDENTITE, 'sauvegarde:donnees': donnees,
        'sauvegarde:creer': Object.assign({ taille: '17,4 Mo' }, donnees) } },
      { nom: 'créer — refus du serveur', id: 'creer', reponses: { identite: IDENTITE, 'sauvegarde:donnees': donnees,
        'sauvegarde:creer': { ok: false, motif: 'echec', detail: 'Action réservée à l’administrateur général.' } } },
      { nom: 'restaurer', id: 'restaurer-backups/2026-08/bk_2026-08-13T00-12-00.enc',
        reponses: { identite: IDENTITE, 'sauvegarde:donnees': donnees,
          'sauvegarde:restaurer': { ok: true, total: 9421, rechargement: true } } },
      { nom: 'supprimer', id: 'supprimer-backups/2026-08/bk_2026-08-13T00-12-00.enc',
        reponses: { identite: IDENTITE, 'sauvegarde:donnees': donnees,
          'sauvegarde:supprimer': Object.assign({}, vide) } }
    ];
  })(),

  // Incidents de sécurité (#26). Registre Loi 25. Le formulaire est bâti à partir
  // des `etapes` reçues du cœur : on en donne trois, couvrant les QUATRE types de
  // champ (text, date, select, textarea), pour que chaque branche de champHtml
  // soit dessinée au moins une fois. Les états d'ouverture ('inc-new', 'inc-<id>',
  // 'vue-<id>') ont chacun leur cas — le DOM du banc est factice, un clic n'y
  // navigue nulle part.
  'incidents.js': (function(){
    var etapes = [
      { cle: 'ident', label: 'Identification', icone: '🧭', champs: [
        { cle: 'ref', label: 'Référence interne', type: 'text', options: null, requis: false, indice: '', exemple: 'Ex. : INC-2026-001 (facultatif)', defaut: '' },
        { cle: 'occurredAt', label: 'Date ou période de survenance', type: 'date', options: null, requis: false, indice: '', exemple: '', defaut: '' },
        { cle: 'knownAt', label: 'Date de prise de connaissance', type: 'date', options: null, requis: true, indice: 'Obligatoire — c’est elle qui fait courir les délais légaux.', exemple: '', defaut: '' },
        { cle: 'incidentType', label: 'Type d’incident', type: 'select', requis: false, indice: '', exemple: '', defaut: '',
          options: [['','—'],['acces','Accès non autorisé'],['vol','Vol'],['hameconnage','Hameçonnage']] }
      ] },
      { cle: 'risk', label: 'Évaluation du risque', icone: '⚖️', champs: [
        { cle: 'seriousRisk', label: 'Risque de préjudice sérieux ?', type: 'select', requis: false, indice: '', exemple: '', defaut: 'non',
          options: [['non','Non'],['oui','Oui'],['evaluation','En cours d’évaluation']] },
        { cle: 'riskReason', label: 'Motifs de cette conclusion', type: 'textarea', options: null, requis: false, indice: '', exemple: '', defaut: '' }
      ] },
      { cle: 'follow', label: 'Suivi & clôture', icone: '✅', champs: [
        { cle: 'status', label: 'État du dossier', type: 'select', requis: false, indice: '', exemple: '', defaut: 'ouvert',
          options: [['ouvert','Ouvert / en cours'],['surveille','Sous surveillance'],['clos','Clôturé']] },
        { cle: 'responsable', label: 'Responsable du dossier', type: 'text', options: null, requis: false, indice: '', exemple: '', defaut: '' },
        { cle: 'notes', label: 'Notes internes', type: 'textarea', options: null, requis: false, indice: '', exemple: '', defaut: '' }
      ] }
    ];
    var incidents = [
      { id: 'i1', ref: 'INC-2026-001', knownAt: '2026-08-10', occurredAt: '2026-08-08', incidentType: 'acces',
        seriousRisk: 'oui', riskReason: 'Courriels et adresses postales de 42 clients, utilisables pour de l’hameçonnage ciblé.',
        status: 'ouvert', responsable: 'Bob Brousseau', notes: 'Corps policier avisé le 11.', caiNotified: 'prevu' },
      { id: 'i2', ref: '', knownAt: '2026-05-02', occurredAt: '2026-05-02', incidentType: 'hameconnage',
        seriousRisk: 'non', riskReason: 'Aucun renseignement n’a été transmis.', status: 'clos', responsable: 'Marie Tremblay', notes: '', caiNotified: 'nonrequis' }
    ];
    var lignes = [
      { id: 'i1', knownAt: '2026-08-10', occurredAt: '2026-08-08', ref: 'INC-2026-001', type: 'Accès non autorisé', peopleCount: '42', seriousRisk: 'oui', status: 'ouvert', cai: 'À faire' },
      { id: 'i2', knownAt: '2026-05-02', occurredAt: '2026-05-02', ref: '', type: 'Hameçonnage', peopleCount: '', seriousRisk: 'non', status: 'clos', cai: 'Non requis' }
    ];
    var donnees = { ok: true, peutModifier: true, peutSupprimer: true, etapes: etapes, lignes: lignes, incidents: incidents,
      stats: { total: 2, ouverts: 1, serieux: 1, caiAFaire: 1 } };
    var vide = { ok: true, peutModifier: true, peutSupprimer: true, etapes: etapes, lignes: [], incidents: [],
      stats: { total: 0, ouverts: 0, serieux: 0, caiAFaire: 0 } };
    var ro = { peutModifier: false, peutSupprimer: false };
    return [
      { nom: 'registre', reponses: { identite: IDENTITE, 'incidents:donnees': donnees,
        'incidents:supprimer': Object.assign({}, vide) } },
      // Le registre VIDE n'est pas un cas dégénéré : c'est l'état NORMAL d'une
      // entreprise qui n'a pas eu d'incident, et l'écran doit quand même dire
      // pourquoi il existe.
      { nom: 'registre vide', reponses: { identite: IDENTITE, 'incidents:donnees': vide } },
      { nom: 'lecture seule', reponses: { identite: IDENTITE, 'incidents:donnees': Object.assign({}, donnees, ro) } },
      { nom: 'assistant — nouveau', id: 'inc-new',
        reponses: { identite: IDENTITE, 'incidents:donnees': donnees,
          'incidents:ecrire': Object.assign({ mode: 'create', id: 'i3' }, donnees) } },
      { nom: 'assistant — modifier', id: 'inc-i1',
        reponses: { identite: IDENTITE, 'incidents:donnees': donnees,
          'incidents:ecrire': Object.assign({ mode: 'edit', id: 'i1' }, donnees) } },
      { nom: 'assistant — date obligatoire refusée', id: 'inc-new',
        reponses: { identite: IDENTITE, 'incidents:donnees': donnees,
          'incidents:ecrire': { ok: false, motif: 'invalide', detail: 'La date de prise de connaissance est obligatoire.' } } },
      { nom: 'fiche de consultation', id: 'vue-i1', reponses: { identite: IDENTITE, 'incidents:donnees': donnees } }
    ];
  })(),

  // Réglages de sécurité (#29) — sortis d'Accès utilisateurs le 2026-08-14.
  // MÊMES données et MÊMES opérations : la séparation est de présentation.
  'reglages-securite.js': (function(){
    var donnees = {
      ok: true, peutModifier: true,
      pwPolicy: { expiryEnabled: true, expiryDays: 60, historyCount: 5, minLength: 8, requireUpper: true, requireNumber: true, requireSpecial: true, changeRateEnabled: true, changeRateCount: 3, changeRateHours: 24, changeLockHours: 24, changeLockNotifyEmail: '' },
      inactivity: { staffEnabled: true, staffDays: 180, custEnabled: true, custDays: 730, idleWarnMin: 15, idleLogoutSec: 60, idleMaxMin: 60 },
      geo: { enabled: false, allowedCountries: ['CA'], ipExceptions: ['203.0.113.7'], exemptStaffIds: ['s1'] },
      stats: { total: 2, actifs: 2, mfa: 1 },
      comptes: [
        { id: 's1', nom: 'Bob Brousseau', email: 'bob@sandriza.com' },
        { id: 's2', nom: 'Marie Tremblay', email: 'marie@sandriza.com' }
      ]
    };
    return [
      { nom: 'réglages', reponses: { identite: IDENTITE, 'securite:donnees': donnees,
        'securite:pwpolicy:ecrire': { ok: true, pwPolicy: donnees.pwPolicy },
        'securite:inactivite:ecrire': { ok: true, inactivity: donnees.inactivity },
        'securite:geo:ecrire': { ok: true, geo: donnees.geo },
        'securite:geo:malocalisation': { ok: true, ip: '203.0.113.7', cc: 'CA', pays: 'Canada', drapeau: '🇨🇦' } } },
      { nom: 'lecture seule', reponses: { identite: IDENTITE,
        'securite:donnees': Object.assign({}, donnees, { peutModifier: false }) } }
    ];
  })(),

  // Configuration des reseaux sociaux (#10) — le DERNIER ecran sans natif.
  // ⚠ Le jeton ne traverse pas : le coeur ne rend qu'un booleen « pose ».
  'sociaux-config.js': (function(){
    var donnees = {
      ok: true, peutEcrire: true, autoPublication: true,
      reseaux: [
        { cle: 'facebook', nom: 'Facebook', actif: true, jetonPose: true,
          extraLabel: 'Identifiant de la Page', extraValeur: '1234567890',
          aide: 'Jeton de longue durée (Page Access Token) — Meta for Developers → Graph API Explorer.', testable: true }, // aides recopiées de social.js (_SOC_CLES)
        { cle: 'instagram', nom: 'Instagram', actif: true, jetonPose: false,
          extraLabel: 'Identifiant du compte professionnel', extraValeur: '',
          aide: 'Jeton Instagram Business — même application Meta, avec l’API Instagram Graph activée.', testable: true },
        { cle: 'pinterest', nom: 'Pinterest', actif: false, jetonPose: false,
          extraLabel: 'Identifiant du tableau', extraValeur: '',
          aide: 'Jeton Pinterest v5 — developers.pinterest.com → Mon application.', testable: false },
        { cle: 'tiktok', nom: 'TikTok', actif: false, jetonPose: true,
          extraLabel: 'Open ID', extraValeur: 'tt_9f3c', aide: 'Jeton TikTok for Business — developers.tiktok.com (validation de l’application requise).', testable: false }
      ]
    };
    return [
      { nom: 'reseaux', reponses: { identite: IDENTITE,
        'sociaux:config:donnees': donnees,
        'sociaux:config:ecrire': donnees,
        'sociaux:config:tester': { ok: true, quoi: 'Page : Sandriza' } } },
      { nom: 'lecture seule', reponses: { identite: IDENTITE,
        'sociaux:config:donnees': Object.assign({}, donnees, { peutEcrire: false }) } },
      { nom: 'test refuse', reponses: { identite: IDENTITE, 'sociaux:config:donnees': donnees,
        'sociaux:config:tester': { ok: false, motif: 'refus', detail: 'Jeton expire.' } } }
    ];
  })(),

  /* Configuration du chat (#31) — l'ecran devenu INATTEIGNABLE parce que la
     fenetre `chat` prend tout l'ecran `chat` sans porter ses reglages.
     ⚠ L'onglet IA s'atteint par l'ID D'OUVERTURE : les deux onglets ne
     traversent pas le meme code, et c'est justement l'onglet qu'on oublie qui
     disparait. */
  'chat-config.js': (function(){
    var donnees = {
      ok: true, peutEcrire: true,
      actif: true, enLigne: true, rotation: true,
      nomAgent: 'Support', nomAffiche: 'Camille',
      photoAgent: 'https://img.sandriza.com/divers/agent.jpg',
      courrielAvis: 'boutique@sandriza.com',
      accueil: 'Bonjour ! Mon nom est {{AGENT}}, comment puis-je vous aider ?',
      accueilEN: 'Hello! My name is {{AGENT}}, how can I help you today?',
      horsLigne: 'Nous sommes présentement hors ligne.',
      horsLigneEN: 'We are currently offline.',
      agents: [
        { nom: 'Sophie', photo: 'https://img.sandriza.com/divers/sophie.jpg', actif: true },
        { nom: 'Camille', photo: '', actif: true },
        { nom: 'Nicolas', photo: '', actif: false }
      ],
      ia: { active: true, produits: true, collections: true, faq: true, retours: true,
            expedition: false, promotions: true,
            regles: 'Ne jamais nommer un concurrent.',
            transfert: 'Je transmets votre question a notre equipe.' },
      groqPosee: true, groqModele: 'llama-3.3-70b-versatile'
    };
    var sansRotation = Object.assign({}, donnees, { rotation: false, nomAffiche: 'Support' });
    return [
      { nom: 'widget', reponses: { identite: IDENTITE,
        'chat:cfg:donnees': donnees, 'chat:cfg:ecrire': donnees,
        'chat:cfg:photo': { ok: true, url: 'https://img.sandriza.com/divers/neuf.jpg' } } },
      { nom: 'nom fixe', reponses: { identite: IDENTITE, 'chat:cfg:donnees': sansRotation } },
      { nom: 'assistant IA', id: 'ia', reponses: { identite: IDENTITE,
        'chat:cfg:donnees': donnees, 'chat:cfg:ia': donnees } },
      // Sans cle Groq, l'assistant ne repond pas : l'ecran doit le DIRE.
      { nom: 'IA sans cle', id: 'ia', reponses: { identite: IDENTITE,
        'chat:cfg:donnees': Object.assign({}, donnees, { groqPosee: false }) } },
      { nom: 'aucun agent', reponses: { identite: IDENTITE,
        'chat:cfg:donnees': Object.assign({}, donnees, { agents: [] }) } },
      { nom: 'lecture seule', reponses: { identite: IDENTITE,
        'chat:cfg:donnees': Object.assign({}, donnees, { peutEcrire: false }) } }
    ];
  })(),

  // Liste noire (#30) — un des six ecrans qui n'avaient aucun natif.
  'listenoire.js': (function(){
    var donnees = { ok: true, peutAjouter: true, peutRetirer: true, entrees: [
      { id: 'bl_1', type: 'email', typeLabel: 'Courriel', valeur: 'fraude@exemple.com',
        note: 'Trois retours frauduleux', quand: '2026-08-02' },
      { id: 'bl_2', type: 'address', typeLabel: 'Adresse', valeur: '12 rue Inconnue, Laval',
        note: '', quand: '2026-07-14' }
    ] };
    return [
      { nom: 'liste', reponses: { identite: IDENTITE, 'listenoire:donnees': donnees,
        'listenoire:retirer': { ok: true, peutAjouter: true, peutRetirer: true, entrees: [] } } },
      // ⚠ Le formulaire s'ouvre par un CLIC : on l'atteint par l'id d'ouverture.
      { nom: 'ajout', id: 'ajout', reponses: { identite: IDENTITE, 'listenoire:donnees': donnees,
        'listenoire:ajouter': Object.assign({}, donnees) } },
      { nom: 'doublon refuse', id: 'ajout', reponses: { identite: IDENTITE, 'listenoire:donnees': donnees,
        'listenoire:ajouter': { ok: false, motif: 'doublon' } } },
      { nom: 'liste vide', reponses: { identite: IDENTITE,
        'listenoire:donnees': { ok: true, peutAjouter: true, peutRetirer: true, entrees: [] } } },
      { nom: 'lecture seule', reponses: { identite: IDENTITE,
        'listenoire:donnees': Object.assign({}, donnees, { peutAjouter: false, peutRetirer: false }) } }
    ];
  })(),

  // Mon profil (#30).
  'profil.js': (function(){
    var base = {
      ok: true, nom: 'Bob Brousseau', prenom: 'Bob', nomFamille: 'Brousseau', nomMax: 60, role: 'Administrateur général', roleIcone: '👑',
      identifiant: 'brousseau', courriel: 'bob@sandriza.com',
      derniereConnexion: '2026-08-13T12:00:00Z',
      questions: ['Dans quelle ville êtes-vous né(e) ?', 'Quel était le nom de votre premier animal de compagnie ?', 'Quel est le nom de votre école primaire ?']
    };
    return [
      { nom: 'questions configurées', reponses: { identite: IDENTITE,
        // (2026-12-27) l'onglet « Ce poste »
        'coquille:poste': { ok: true, demarrage: true, veille: true, icone: true, dossier: 'C:\\Users\\Poste\\Documents\\SANDRIZA\\Exports' },
        'coquille:posteRegler': { ok: true, demarrage: true, veille: true, icone: true, dossier: 'C:\\Users\\Poste\\Documents\\SANDRIZA\\Exports', fait: true },
        'profil:donnees': Object.assign({ questionsPosees: true, q1: 'Dans quelle ville êtes-vous né(e) ?', q2: 'Quel était le nom de votre premier animal de compagnie ?' }, base),
        'profil:motdepasse': { ok: true },
        'profil:nom': Object.assign({ questionsPosees: true, q1: 'Dans quelle ville êtes-vous né(e) ?', q2: 'Quel était le nom de votre premier animal de compagnie ?' }, base, { nom: 'Robert Brousseau', prenom: 'Robert' }),
        'profil:questions': Object.assign({ questionsPosees: true, q1: 'Dans quelle ville êtes-vous né(e) ?', q2: 'Quel était le nom de votre premier animal de compagnie ?' }, base) } },
      // (2026-11-28) Le nom refusé par le serveur : l'encadré le dit à côté du bouton.
      { nom: 'nom refusé', reponses: { identite: IDENTITE,
        'profil:donnees': Object.assign({ questionsPosees: true, q1: 'Dans quelle ville êtes-vous né(e) ?', q2: 'Quel était le nom de votre premier animal de compagnie ?' }, base),
        'profil:nom': { ok: false, motif: 'refus', detail: 'Le serveur a refusé le changement de nom.' } } },
      // ⚠ L'etat le plus grave : aucune reponse enregistree, donc aucune
      // recuperation possible par cette voie. L'ecran doit le DIRE.
      { nom: 'aucune question', reponses: { identite: IDENTITE,
        'profil:donnees': Object.assign({ questionsPosees: false, q1: '', q2: '' }, base) } },
      { nom: 'mot de passe refuse', reponses: { identite: IDENTITE,
        'profil:donnees': Object.assign({ questionsPosees: true, q1: 'Dans quelle ville êtes-vous né(e) ?', q2: 'Quel était le nom de votre premier animal de compagnie ?' }, base),
        'profil:motdepasse': { ok: false, motif: 'refus', detail: 'Mot de passe actuel incorrect.' } } }
    ];
  })(),

  // Journaux (#7 Lot 7a). Chaque onglet a son cas d'ouverture (le clic ne navigue
  // pas sur le DOM du banc). ⚠ Les VERROUS ne sont plus un onglet depuis le
  // 3.39.0 (#35) : ils ont leur fenêtre, et leur propre cas plus bas.
  /* Verrous (#35) — ETAT VIVANT, sorti des Journaux. Trois cas :
     - la liste normale (un verrou tenu, un verrou eteint) ;
     - la liste VIDE, l'etat le plus frequent en vrai (personne ne tient rien) ;
     - le REFUS de droit, qui doit se lire en clair et non en code. */
  /* Générations (2026-10-18) — la fenêtre née de « je clique, rien ne se passe ». Quatre cas : la liste COMPLÈTE (une
     en cours chez The New Black, une à confirmer, une terminée, une échouée, une interrompue) ; une seule EN COURS ;
     la liste VIDE ; le pont qui ne répond pas. Les heures sont relatives au chargement : les durées vivent. */
  'generations.js': (function(){
    var T0 = Date.now();
    var LIBS = ['Envoi des photos', 'Génération 3D chez The New Black', 'Téléchargement du modèle', 'Détourage et recalage des photos devant/dos',
      'Projection des photos sur le modèle', 'Relief inventé effacé sous les photos', 'Couleur fidèle', 'Compression', 'Contrôle de conformité',
      'Dépôt (R2 et photothèque)', 'Posé sur la fiche'];
    var et = function(n, cours, t0){ return LIBS.map(function(lib, i){ return { lib: lib, etat: i < n ? 'fait' : (i === n && cours ? cours : 'att'),
      t0: i <= n ? t0 + i * 4000 : 0, t1: i < n ? t0 + i * 4000 + (i === 1 ? 142000 : 3500) : 0 }; }); };
    var g = function(id, nom, etat, n, cours, age, extra){ var x = { id: id, genre: '3d', produit: 'p_' + id, produitNom: nom, sku: 'SZ-' + id.toUpperCase(),
      par: 'Bob Brousseau', etat: etat, etapeCourante: Math.min(n, 10), etapes: et(n, cours, T0 - age), cout: 0.65, debut: T0 - age,
      fin: (etat === 'cours' || etat === 'attente') ? 0 : T0 - age + 200000, dureeEstimee: 150 }; for (var k in (extra || {})) x[k] = extra[k]; return x; };
    var tout = [
      g('walla', 'Chemise Walla', 'cours', 1, 'cours', 74000),
      g('mila', 'Robe Mila en lin', 'attente', 10, 'attente', 3600000, { conformite: { devant: 81, dos: 92, reliefEfface: 54 } }),
      g('odile', 'Veste Odile', 'fini', 11, '', 7200000, { conformite: { devant: 97, dos: 93, reliefEfface: 58 },
        message: 'Aperçu 3D posé sur la fiche (1214 Ko) · conforme au devant : 97 %, au dos : 93 % · relief inventé effacé à 58 % · rendu PH-000091 dans la photothèque.' }),
      g('anais', 'Jupe Anaïs', 'echec', 2, 'err', 86400000, { message: 'Téléchargement du modèle : le lien du modèle a expiré chez The New Black.' }),
      g('celeste', 'Pull Céleste', 'interrompu', 1, 'err', 172800000, { vu: true, message: 'Interrompue — 0,65 $ US déjà engagés chez The New Black.' }),
      // (2026-10-19) le vêtement sans mannequin du Studio : quatre étapes, la deuxième chez The New Black
      { id: 'fant1', genre: 'fantome', produit: 'p_walla', produitNom: 'Chemise Walla', sku: 'HAU-000072', par: 'Bob Brousseau', etat: 'cours',
        etapeCourante: 1, palier: 'pro', dureeEstimee: 75, cout: 0.13, debut: T0 - 30000, fin: 0,
        etapes: [{ lib: 'Contrôle du prix', etat: 'fait', t0: T0 - 30000, t1: T0 - 29000 }, { lib: 'Retrait du mannequin chez The New Black', etat: 'cours', t0: T0 - 29000, t1: 0 },
          { lib: 'Couleur fidèle', etat: 'att', t0: 0, t1: 0 }, { lib: 'Détourage et finition', etat: 'att', t0: 0, t1: 0 }] }
    ];
    return [
      { nom: 'liste complete', reponses: { identite: IDENTITE, 'generations:etat': { ok: true, liste: tout }, 'generations:agir': { ok: true, n: 1 }, 'produits:ouvrir': { ok: true } } },
      { nom: 'une seule en cours', reponses: { identite: IDENTITE, 'generations:etat': { ok: true, liste: [tout[0]] }, 'generations:agir': { ok: true, n: 1 } } },
      { nom: 'aucune generation', reponses: { identite: IDENTITE, 'generations:etat': { ok: true, liste: [] } } },
      { nom: 'pont muet', reponses: { identite: IDENTITE, 'generations:etat': { ok: false, motif: 'pont_indisponible' } } }
    ];
  })(),

  /* Le suivi des générations dans sa petite fenêtre (2026-10-19) : la boîte des Photos, une par génération. Trois cas :
     un rendu photo de l'Atelier EN COURS avec un aperçu 3D TERMINÉ à l'instant et un sans-mannequin ÉCHOUÉ ; une seule
     en cours ; la file vide (rien ne se dessine, la fenêtre se cache). */
  'taches.js': (function(){
    var T0 = Date.now();
    var atl = { id: 'atl1', genre: 'atelier', produit: '', produitNom: 'Atelier · Robe portefeuille', etat: 'cours', etapeCourante: 2, cout: 0.065,
      debut: T0 - 20000, fin: 0, dureeEstimee: 30,
      etapes: [{ lib: 'Capture de la vue 3D', etat: 'fait', t0: T0 - 20000, t1: T0 - 18500 }, { lib: 'Contrôle du prix', etat: 'fait', t0: T0 - 18500, t1: T0 - 17000 },
        { lib: 'Génération chez The New Black', etat: 'cours', t0: T0 - 17000, t1: 0 }, { lib: 'Rangement dans la photothèque', etat: 'att', t0: 0, t1: 0 }] };
    var fini = { id: 'g3d', genre: '3d', produit: 'p_walla', produitNom: 'Chemise Walla', etat: 'fini', etapeCourante: 1, cout: 0.65, debut: T0 - 200000,
      fin: T0 - 2000, dureeEstimee: 150, etapes: [{ lib: 'Envoi des photos', etat: 'fait', t0: T0 - 200000, t1: T0 - 196000 },
        { lib: 'Génération 3D chez The New Black', etat: 'fait', t0: T0 - 196000, t1: T0 - 2000 }] };
    var echec = { id: 'fan1', genre: 'fantome', produit: 'p_mila', produitNom: 'Robe Mila en lin', etat: 'echec', etapeCourante: 1, cout: 0.195,
      debut: T0 - 60000, fin: T0 - 30000, dureeEstimee: 45, message: 'Le prix a changé : 0,26 $ US. Rien n’a été lancé.',
      etapes: [{ lib: 'Contrôle du prix', etat: 'err', t0: T0 - 60000, t1: T0 - 59000 }, { lib: 'Retrait du mannequin chez The New Black', etat: 'att', t0: 0, t1: 0 }] };
    return [
      { nom: 'trois generations', reponses: { 'generations:etat': { ok: true, liste: [atl, fini, echec] }, 'generations:agir': { ok: true } },
        exige: ['class="suivi', 'Atelier · Robe portefeuille', '3/4 · ', 'Tout le détail', 'Annuler', 'Fermer', 'class="jauge"'] },
      { nom: 'une seule en cours', reponses: { 'generations:etat': { ok: true, liste: [atl] }, 'generations:agir': { ok: true } } },
      { nom: 'file vide', reponses: { 'generations:etat': { ok: true, liste: [] } } }
    ];
  })(),

  'verrous.js': (function(){
    var verrous = { ok: true, peutModifier: true, locks: [
      { scope: 'orders', scopeLabel: 'Commandes', id: 'ord_1', label: 'CMD-1042', who: 'Marie Tremblay', age: '3 min', since: '2026-08-13T11:57:00Z', expired: false, sessionAlive: true, expiresIn: 45, mine: false },
      { scope: 'products', scopeLabel: 'Produits', id: 'p_9', label: 'Robe', who: 'Bob', age: '2 h', since: '2026-08-13T10:00:00Z', expired: true, sessionAlive: false, expiresIn: 0, mine: true }
    ] };
    return [
      { nom: 'liste (un actif, un eteint)', reponses: { identite: IDENTITE, 'journal:verrous': verrous,
        'journal:deverrouiller': { ok: true }, 'journal:deverrouiller:tout': { ok: true } } },
      { nom: 'aucun verrou', reponses: { identite: IDENTITE, 'journal:verrous': { ok: true, peutModifier: true, locks: [] } } },
      { nom: 'refuse (pas administrateur général)', reponses: { identite: IDENTITE, 'journal:verrous': { ok: false, motif: 'droit' } } }
    ];
  })(),

  /* ⚠⚠ LES JEUX D'ESSAI DE `veilleur-config.js` SONT PARTIS LE 2026-09-09, avec
     la fenêtre. Ils décrivaient les états d'un SECOND PROCESSUS — « en marche »,
     « ne tourne pas », « en pause » — et ce processus n'existe plus depuis
     4.67.0 : la veille vit dans l'application, son icône lui appartient.
     ⚠ C'est la DEUXIÈME purge de ce bloc, et c'est la même leçon que la
     première (2026-09-06, le retrait du jeton) : un jeu d'essai qui décrit un
     état devenu IMPOSSIBLE ne protège plus rien, il fige une conception
     abandonnée — et il donne un vert qui ne parle de rien. */

  'journaux.js': (function(){
    var donnees = {
      ok: true, isSuper: true, peutModifier: true, statsHidden: false,
      acces: [
        { ts: '2026-08-13T12:00:00Z', type: 'login_ok', nom: 'Bob Brousseau', email: 'bob@sandriza.com', ip: '203.0.113.7', cc: 'CA', pays: 'Canada', ville: 'Québec', action: 'Connexion réussie' },
        { ts: '2026-08-13T11:00:00Z', type: 'login_fail', nom: '', email: 'x@y.com', ip: '198.51.100.9', cc: 'US', pays: 'États-Unis', ville: '', action: 'Identifiants invalides — x@y.com' } // actions recopiées de staff.js (addLog) et cron-daily-stats.php
      ],
      automations: [ { ts: '2026-08-13T06:00:00Z', section: 'stats', action: 'Résumé statistiques quotidien envoyé à admin@sandriza.com.' } ],
      prints: [
        { at: 1723545600000, kind: 'order', kindLabel: 'Bon de commande', label: 'CMD-1042', size: '4x6', dpi: 203, qty: 1, printer: 'Phomemo', via: 'agent', who: 'Bob', poste: 'A1', ok: true, note: '' },
        { at: 1723542000000, kind: 'shipping', kindLabel: "Étiquette d'expédition", label: 'Colis', size: '', dpi: '', qty: 2, printer: 'Zebra', via: 'navigateur', who: 'Marie', poste: '', ok: false, note: 'Bourrage' }
      ],
      printKinds: [ { key: 'order', label: 'Bon de commande' }, { key: 'shipping', label: "Étiquette d'expédition" } ], // printagent.js (PRINT_KINDS)
      recherches: [ { q: 'robe rouge taille 12', fois: 8, derniere: '2026-08-13' }, { q: 'bottes hiver', fois: 3, derniere: '2026-08-12' } ],
      /* ⚠ TROIS FORMES, parce que l'onglet en dessine trois : une erreur NON VUE
         avec sa pile et plusieurs routes, une VUE (ligne estompée), et un échec
         de CHARGEMENT de ressource — qui n'a ni ligne ni pile. Un jeu qui n'en
         porterait qu'une laisserait deux branches non éprouvées. */
      jsErreurs: [
        { id: 'jse_1', message: 'Cannot read properties of undefined (reading ‘prix’)',
          fichier: 'shop.js?v=20260822a', ligne: 412, colonne: 18,
          pile: 'at rendreFiche (shop.js:412)\nat App.render (app.js:88)',
          genre: 'erreur', n: 37, routes: ['/#/produit/robe-aurore', '/#/boutique'],
          agent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5)', ecran: '390x844',
          premier: '2026-08-20T09:12:00Z', dernier: '2026-08-22T17:40:00Z', vu: false },
        { id: 'jse_2', message: 'Promesse rejetée : reseau coupe',
          fichier: '', ligne: 0, colonne: 0, pile: '', genre: 'promesse', n: 4,
          routes: ['/#/panier'], agent: '', ecran: '',
          premier: '2026-08-21T14:00:00Z', dernier: '2026-08-21T14:20:00Z', vu: true },
        { id: 'jse_3', message: 'Chargement impossible',
          fichier: 'promo.js?v=20260819b', ligne: 0, colonne: 0, pile: '',
          genre: 'ressource', n: 2, routes: [], agent: '', ecran: '',
          premier: '2026-08-22T08:00:00Z', dernier: '2026-08-22T08:01:00Z', vu: false },
      ],
      jsErreursTotal: 3, jsErreursNeuves: 2,
      stats: { loginOk: 1, loginFail: 1, mfaFail: 0, geoBlocked: 0, ips: 2 },
      accesTotal: 2, autoTotal: 1, printsTotal: 2, recherchesTotal: 2
    };
    return [
      { nom: 'accès', reponses: { identite: IDENTITE, 'journal:donnees': donnees, 'journal:stats': { ok: true, statsHidden: true }, 'journal:purger:acces': { ok: true, conserves: 2 }, 'journal:export:acces': { ok: true } } },
      // ⚠ `autoTotal: 1` ET `conserves: 1` : le compte rendu par la purge de cet
      // onglet est celui des AUTOMATISATIONS, pas le total du journal (4.58.0).
      { nom: 'automatisations', id: 'automatisations', reponses: { identite: IDENTITE, 'journal:donnees': donnees,
        'journal:purger:auto': { ok: true, conserves: 1 }, 'journal:export:auto': { ok: true } } },
      { nom: 'impressions', id: 'impressions', reponses: { identite: IDENTITE, 'journal:donnees': donnees, 'journal:purger:prints': { ok: true, conserves: 2 }, 'journal:export:prints': { ok: true } } },
      { nom: 'sans résultat', id: 'recherches', reponses: { identite: IDENTITE, 'journal:donnees': donnees } },
      // ⚠ `id: 'jserreurs'` OUVRE L'ONGLET. Le contrôle ne clique pas : sans
      // cette porte, la vue des erreurs des clientes n'était jamais dessinée
      // (vérifié par une variable libre injectée dedans, qui n'était PAS vue).
      { nom: 'erreurs des clients', id: 'jserreurs', reponses: { identite: IDENTITE, 'journal:donnees': donnees,
        'journal:jsErreursVues': { ok: true, n: 2 }, 'journal:jsErreursPurger': { ok: true, efface: 3 } } },
      { nom: 'SMS (serveur)', id: 'sms', reponses: { identite: IDENTITE, 'journal:donnees': donnees,
        'journal:sms': { ok: true, sms: [ { id: 's1', from: '+14185550142', to: '+14185550000', body: 'Bonjour, ma commande ?', direction: 'inbound', date: '2026-08-13T12:00:00Z', read: false } ] } } },
      // Appels Twilio (2026-10-03) : un appel répondu et renvoyé, un manqué, un émis.
      { nom: 'appels (serveur)', id: 'appels', exige: ['12 appels', 'renvoyé à'], reponses: { identite: IDENTITE, 'journal:donnees': donnees,
        'journal:appels': { ok: true, jours: 90, tronque: false, appels: [
          { sid: 'CA1', from: '+14185550142', to: '+14185550000', direction: 'inbound', status: 'completed', startTime: 'Fri, 03 Oct 2026 14:12:00 +0000', duration: 187, price: 0.0255, priceUnit: 'USD', renvoyeA: '+14185559999' },
          { sid: 'CA2', from: '+15145550111', to: '+14185550000', direction: 'inbound', status: 'no-answer', startTime: 'Thu, 02 Oct 2026 19:40:00 +0000', duration: 0, price: null, priceUnit: 'USD' },
          { sid: 'CA3', from: '+14185550000', to: '+14185550142', direction: 'outbound-api', status: 'completed', startTime: 'Wed, 01 Oct 2026 10:05:00 +0000', duration: 64, price: 0.014, priceUnit: 'USD' },
          { sid: 'CA4', from: '+14185551004', to: '+14185550000', direction: 'inbound', status: 'completed', startTime: 'Tue, 30 Sep 2026 14:00:00 +0000', duration: 44, price: 0.01, priceUnit: 'USD' },
          { sid: 'CA5', from: '+14185551005', to: '+14185550000', direction: 'inbound', status: 'completed', startTime: 'Tue, 30 Sep 2026 15:00:00 +0000', duration: 55, price: 0.01, priceUnit: 'USD' },
          { sid: 'CA6', from: '+14185551006', to: '+14185550000', direction: 'inbound', status: 'busy', startTime: 'Tue, 30 Sep 2026 16:00:00 +0000', duration: 66, price: 0.01, priceUnit: 'USD' },
          { sid: 'CA7', from: '+14185551007', to: '+14185550000', direction: 'inbound', status: 'completed', startTime: 'Tue, 30 Sep 2026 17:00:00 +0000', duration: 77, price: 0.01, priceUnit: 'USD' },
          { sid: 'CA8', from: '+14185551008', to: '+14185550000', direction: 'inbound', status: 'completed', startTime: 'Tue, 30 Sep 2026 18:00:00 +0000', duration: 88, price: 0.01, priceUnit: 'USD' },
          { sid: 'CA9', from: '+14185551009', to: '+14185550000', direction: 'inbound', status: 'busy', startTime: 'Tue, 30 Sep 2026 19:00:00 +0000', duration: 99, price: 0.01, priceUnit: 'USD' },
          { sid: 'CA10', from: '+14185551010', to: '+14185550000', direction: 'inbound', status: 'completed', startTime: 'Tue, 30 Sep 2026 10:00:00 +0000', duration: 110, price: 0.01, priceUnit: 'USD' },
          { sid: 'CA11', from: '+14185551011', to: '+14185550000', direction: 'inbound', status: 'completed', startTime: 'Tue, 30 Sep 2026 11:00:00 +0000', duration: 121, price: 0.01, priceUnit: 'USD' },
          { sid: 'CA12', from: '+14185551012', to: '+14185550000', direction: 'inbound', status: 'busy', startTime: 'Tue, 30 Sep 2026 12:00:00 +0000', duration: 132, price: 0.01, priceUnit: 'USD' } ] } } },
      { nom: 'accès comptables (serveur)', id: 'comptable', reponses: { identite: IDENTITE, 'journal:donnees': donnees,
        'liens:journal': { ok: true, journal: [ { au: '2026-08-13T09:00:00Z', canal: 'comptable', genre: 'ouvert', ip: '203.0.113.7', lienId: 'ab12cd34ef', detail: 'Portail comptable', qui: 'cabinet@exemple.com' } ] } } },
      // Le suivi des actions du personnel (2026-12-28) : un ajout, une modification à plus de trois champs, un retrait, un champ masqué.
      { nom: 'actions (serveur)', id: 'actions', exige: ['247 actions', 'Actions plus anciennes'], reponses: { identite: IDENTITE, 'journal:donnees': donnees,
        'journal:actions': { ok: true, total: 247, suite: true, jours: 365, personnes: [{ id: 'st1', nom: 'mtremblay' }, { id: 'st2', nom: 'jroy' }], objets: ['products', 'staff', 'config'],
          actions: [
            { id: 903, ts: 1786624200, staffId: 'st1', qui: 'mtremblay', genre: 'modif', objet: 'products', recId: 'prod_0012', libelle: 'Cape Frontenac', ip: '203.0.113.7', op: 'upsert',
              champs: [['price', 49.99, 59.99], ['active', false, true], ['name', 'Cape', 'Cape Frontenac'], ['sku', null, 'MAN-000014']] },
            { id: 902, ts: 1786620600, staffId: 'st2', qui: 'jroy', genre: 'ajout', objet: 'products', recId: 'prod_0013', libelle: 'Poncho Mustang', ip: '203.0.113.8', op: 'upsert', champs: [] },
            { id: 901, ts: 1786617000, staffId: 'st1', qui: 'mtremblay', genre: 'retrait', objet: 'products', recId: 'prod_0009', libelle: 'Collier', ip: '203.0.113.7', op: 'delete', champs: [] },
            { id: 900, ts: 1786613400, staffId: 'st2', qui: 'jroy', genre: 'modif', objet: 'staff', recId: 'st3', libelle: 'abouchard', ip: '', op: 'upsert', champs: [['pin', null, null]] } ] } } },
      { nom: 'accès (non administrateur général)', reponses: { identite: IDENTITE, 'journal:donnees': Object.assign({}, donnees, { isSuper: false, peutModifier: false }) } },
      /* ══ LES LISTES PLAFONNÉES DOIVENT LE DIRE (2026-09-05) ══════════════════
         Tous les jeux ci-dessus portent un total ÉGAL au nombre de lignes
         (`accesTotal: 2` pour deux lignes) : aucun n'éprouvait donc le seul cas
         qui compte, celui où le cœur a coupé. Les fenêtres pouvaient rester
         muettes — et elles l'étaient — sans qu'un seul contrôle rougisse.
         ⚠ `exige` porte la PHRASE, pas le nombre : c'est « 2 sur 1245 » qui
         apprend quelque chose ; « 1245 » tout seul, au-dessus de deux lignes,
         était justement l'ancien affichage. */
      { nom: 'accès — liste coupée, le dit', exige: ['2 sur 1245 entrées'],
        reponses: { identite: IDENTITE, 'journal:donnees': Object.assign({}, donnees, { accesTotal: 1245 }) } },
      { nom: 'automatisations — liste coupée, le dit', id: 'automatisations', exige: ['1 sur 812 entrées'],
        reponses: { identite: IDENTITE, 'journal:donnees': Object.assign({}, donnees, { autoTotal: 812 }) } },
      { nom: 'sans résultat — liste coupée, le dit', id: 'recherches', exige: ['2 sur 640 termes distincts'],
        reponses: { identite: IDENTITE, 'journal:donnees': Object.assign({}, donnees, { recherchesTotal: 640 }) } },
      { nom: 'erreurs des clients — liste coupée, le dit', id: 'jserreurs', exige: ['3 sur 977 défauts distincts'],
        reponses: { identite: IDENTITE, 'journal:donnees': Object.assign({}, donnees, { jsErreursTotal: 977 }) } },
      /* ⚠ Les impressions n'ont pas de phrase « sur » : leur nombre vit dans une
         TUILE, et « 2 sur 1500 travaux » n'y tiendrait pas. C'est le total qui y
         est affiché — il ne l'était pas du tout avant, la tuile comptant les
         lignes reçues, c'est-à-dire le plafond. */
      { nom: 'impressions — la tuile montre le vrai total', id: 'impressions', exige: ['>1500</div><div class="l">travaux'],
        reponses: { identite: IDENTITE, 'journal:donnees': Object.assign({}, donnees, { printsTotal: 1500 }) } },
      // Recherche inter-journaux (Lot 7c) : ouvre l'onglet et lance 'q-203' → le
      // faux pont renvoie des résultats groupés, ce qui éprouve le rendu des groupes.
      { nom: 'recherche (résultats groupés)', id: 'q-203', reponses: { identite: IDENTITE, 'journal:donnees': donnees,
        'journal:recherche': { ok: true, q: '203', total: 2, groupes: [
          { cle: 'acces', label: '🔐 Accès', onglet: 'acces', total: 1, entrees: [ { ts: '2026-08-13T12:00:00Z', type: 'login_ok', nom: 'Bob Brousseau', email: 'bob@sandriza.com', ip: '203.0.113.7', cc: 'CA', pays: 'Canada', ville: 'Québec', action: 'Connexion réussie' } ] },
          { cle: 'impressions', label: '🖨 Impressions', onglet: 'impressions', total: 1, entrees: [ { at: 1723545600000, kind: 'order', kindLabel: 'Bon de commande', label: 'CMD-203', printer: 'Phomemo', who: 'Bob', qty: 1, ok: true } ] },
          { cle: 'recherches', label: '🔎 Recherches sans résultat', onglet: 'recherches', total: 1, entrees: [ { q: 'article 203', fois: 2, derniere: '2026-08-13' } ] }
        ] },
        'journal:sms': { ok: true, sms: [ { id: 's1', from: '+1203', to: '+14185550000', body: 'test 203', direction: 'inbound', date: '2026-08-13T12:00:00Z' } ] },
        'liens:journal': { ok: true, journal: [ { au: '2026-08-13T09:00:00Z', canal: 'comptable', genre: 'ouvert', ip: '203.0.113.7', lienId: 'ab12cd34', detail: 'Portail', qui: 'cab@x.com' } ] } } }
    ];
  })(),

  // Mode lancement (palier 5, DERNIER — garde absolue). Pas de secret. Deux états :
  // pré-lancement (protégé, variable absente) et en ligne (piloté par ELG_LAUNCHED).
  'lancement.js': [
    { nom: 'pré-lancement (protégé)', reponses: { identite: IDENTITE,
      'config:lancement:donnees': { ok: true, peutModifier: true, enLigne: false, envPresente: false, envValeur: '', coherent: true },
      'config:vip:donnees': { ok: true, peutModifier: true, lance: false, compteMotif: '', compte: { vips: 12, envoyes: 0, aEnvoyer: 12, retirees: 0 }, cfg: { actif: true, titre: 'Soyez la première', titreEN: 'Be the first', texte: 'Inscrivez-vous.', texteEN: 'Sign up.', rabaisPct: 15, validiteJours: 30 } } } },
    { nom: 'en ligne (variable Render)', reponses: { identite: IDENTITE,
      'config:lancement:donnees': { ok: true, peutModifier: true, enLigne: true, envPresente: true, envValeur: '1', coherent: true },
      'config:vip:donnees': { ok: true, peutModifier: true, lance: true, compteMotif: '', compte: { vips: 12, envoyes: 0, aEnvoyer: 12, retirees: 0 }, cfg: { actif: true, titre: 'Soyez la première', titreEN: 'Be the first', texte: 'Inscrivez-vous.', texteEN: 'Sign up.', rabaisPct: 15, validiteJours: 30 } } } },
  ],

  // Page d'accueil (palier 5). Pas de secret ; images = URL. Trois états : liste,
  // éditeur héro (le plus complexe), lecture seule.
  'accueil.js': (() => {
    const GRADS = [{ label: 'Nuit bleue', value: 'linear-gradient(135deg,#1a1a2e,#0f3460)' }, { label: 'Violet royal', value: 'linear-gradient(135deg,#2d1040,#7c3aed)' }];
    // noms des blocs recopiés de data.js (_HP_DEFAULTS), descriptions de admin.js (_HP_DESC)
    const BLOCS = (peut) => ({ ok: true, peutModifier: peut, gradients: GRADS, blocs: [
      { id: 'hero', label: 'Bannière héros', order: 0, visible: true, icon: '🖼️', desc: 'Diaporama plein écran avec transitions',
        content: { sliderEffect: 'fade', sliderInterval: 6, sliderAutoplay: true, slides: [
          { id: 's1', image: '', gradient: GRADS[0].value, overlay: 0.4, eyebrow: 'Nouvelle Collection', title: 'L’élégance au quotidien', subtitle: 'Découvrez notre sélection.', cta1Text: 'Découvrir', cta1Href: '#shop', cta2Text: '', cta2Href: '' },
          { id: 's2', image: 'https://exemple.r2.dev/divers/h2.jpg', gradient: GRADS[1].value, overlay: 0.3, eyebrow: 'Soldes', title: 'Jusqu’à -50%', subtitle: '', cta1Text: 'Voir', cta1Href: '#shop?finalSale=1', cta2Text: '', cta2Href: '' },
        ] } },
      { id: 'categories', label: 'Grille catégories', order: 1, visible: true, icon: '🗂️', desc: 'Grille des catégories', content: { eyebrow: 'Explorer', title: 'Nos catégories' } },
      { id: 'banner', label: 'Bannière livraison', order: 2, visible: false, icon: '📢', desc: 'Bannière bas de page avec CTA', content: { eyebrow: '', title: 'Infolettre', subtitle: 'Inscrivez-vous.', ctaText: 'S’abonner', ctaHref: '#shop' } },
    ] });
    return [
      { nom: 'liste des blocs', reponses: { identite: IDENTITE, 'config:accueil:donnees': BLOCS(true) } },
      { nom: 'éditeur héro', id: 'hero', reponses: { identite: IDENTITE, 'config:accueil:donnees': BLOCS(true) } },
      { nom: 'lecture seule', reponses: { identite: IDENTITE, 'config:accueil:donnees': BLOCS(false) } },
    ];
  })(),

  // Base de données (Turso/R2, palier 5). Pas de secret. Deux états : modifiable
  // (avec occupation) et lecture seule.
  'bd.js': [
    { nom: 'modifiable + occupation', reponses: { identite: IDENTITE,
      'config:bd:donnees': { ok: true, peutModifier: true, cles: ['ship_cfg', 'nav_cfg', 'tax_rules', 'phone_cfg', 'logo_library'] },
      'config:bd:stockage': { ok: true, turso: { bytes: 89 * 1024, limit: 5 * 1024 * 1024 * 1024 }, r2: { bytes: 240 * 1024 * 1024, limit: 10 * 1024 * 1024 * 1024 },
        r2secours: { bytes: 610 * 1024 * 1024, limit: 10 * 1024 * 1024 * 1024, complet: true, dossiers: [{ nom: 'fichiers', bytes: 420 * 1024 * 1024, n: 1100 }, { nom: 'code', bytes: 60 * 1024 * 1024, n: 2 }] } } } },
    { nom: 'lecture seule', reponses: { identite: IDENTITE,
      'config:bd:donnees': { ok: true, peutModifier: false, cles: ['ship_cfg', 'nav_cfg'] },
      'config:bd:stockage': { ok: true, turso: { bytes: 89 * 1024, limit: 5 * 1024 * 1024 * 1024 }, r2: null } } },
  ],

  // Statistiques GA4 (config, palier 5). ⚠ Secret : clé de compte de service en
  // booléen. Deux états : clé configurée (modifiable) et lecture seule.
  'analytics.js': [
    { nom: 'configuré, modifiable', reponses: { identite: IDENTITE, 'config:analytics:donnees': {
      ok: true, peutModifier: true, cfg: { enabled: true, measurementId: 'G-ABC123', propertyId: '456789012', hasServiceAccount: true } } } },
    { nom: 'vierge, lecture seule', reponses: { identite: IDENTITE, 'config:analytics:donnees': {
      ok: true, peutModifier: false, cfg: { enabled: false, measurementId: '', propertyId: '', hasServiceAccount: false } } } },
  ],

  // Logothèque (palier 5, Configuration). Images R2 ; pas de secret. Deux états :
  // liste garnie (modifiable) et lecture seule. L'import/recadrage se déclenche au
  // choix d'un fichier (non simulable ici — le rendu de la liste suffit au banc).
  /* ⚠ DES LOGOS DE VRAIE FORME (2026-10-01) : des adresses factices se dessinaient
     en images CASSEES, et la capture ne montrait rien des vignettes. Un bandeau
     800 × 240 et un carre 512 × 512, transparents, comme les vrais. */
  'logotheque.js': [
    { nom: 'liste garnie', reponses: { identite: IDENTITE, 'config:logotheque:donnees': { ok: true, peutModifier: true, logos: [
      { id: 'lg1', name: 'Logo principal', url: LOGO_BANDEAU, w: 800, h: 240, alpha: true, printW: 2, printH: 0.6, dpi: 400, mode: 'keep' },
      { id: 'lg2', name: 'Filigrane', url: LOGO_CARRE, w: 512, h: 512, alpha: true, printW: 0, printH: 0, dpi: 0, mode: 'crop' },
    ] } } },
    { nom: 'lecture seule', reponses: { identite: IDENTITE, 'config:logotheque:donnees': { ok: true, peutModifier: false, logos: [
      { id: 'lg1', name: 'Logo principal', url: LOGO_BANDEAU, w: 800, h: 240, alpha: true, printW: 2, printH: 0.6, dpi: 400, mode: 'keep' },
    ] } } },
  ],

  // Gabarits courriel (palier 5, Communications). Style des courriels + attribution
  // par fonction ; pas de secret. TROIS états : liste, éditeur, lecture seule.
  'gabarits.js': (() => {
    const DONNEES = (peut) => ({ ok: true, peutModifier: peut, marque: 'SANDRIZA', tagline: 'ÉLÉGANCE · RAFFINEMENT · STYLE',
      fonctions: [
        { key: 'order_confirm', label: '🛒 Confirmation de commande', module: 'Panier' },
        { key: 'shipping',      label: "🚚 Avis d'expédition",        module: 'Expédition' }, // libellés recopiés de admin.js (_EMAIL_FUNCTIONS)
        { key: 'newsletter',    label: '📧 Campagnes infolettre',      module: 'Newsletter' },
      ],
      gabarits: [
        { id: 'default', name: 'Défaut', headerBgFrom: '#1a1a2e', headerBgTo: '#2d1b69', headerSubtitle: '',
          footerBg: '#1a1a2e', footerTextColor: '#c4a882', animated: false, gifBanner: false, supprimable: false },
        { id: 'tpl_promo', name: 'Promotionnel', headerBgFrom: '#7c2d12', headerBgTo: '#b45309', headerSubtitle: 'OFFRES',
          footerBg: '#1a1a2e', footerTextColor: '#fbbf24', animated: true, gifBanner: true, supprimable: true },
      ],
      attributions: { order_confirm: 'default', shipping: 'default', newsletter: 'tpl_promo' } });
    return [
      { nom: 'liste + attributions', reponses: { identite: IDENTITE, 'config:gabarits:donnees': DONNEES(true) } },
      { nom: 'éditeur (modification)', id: 'tpl_promo', reponses: { identite: IDENTITE, 'config:gabarits:donnees': DONNEES(true),
        'config:gabarits:gifApercu': { ok: true, dataUrl: 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7' } } },
      { nom: 'lecture seule', reponses: { identite: IDENTITE, 'config:gabarits:donnees': DONNEES(false) } },
    ];
  })(),

  /* Modèles par vue (palier 5, Configuration). Une photo par angle ; pas de secret.
     ⚠ DEUX BLOCS DEPUIS LE 2026-08-20, donc DEUX listes à servir : les quatre
     angles fixes, et la bibliothèque OUVERTE de mannequins de l'habillage IA.
     Un troisième cas éprouve la clé fal.ai ABSENTE : c'est le seul état où la
     fenêtre dit quelque chose de plus, et il se voit sans clé sous la main. */
  'modeles.js': [
    { nom: 'garni, modifiable', reponses: { identite: IDENTITE,
      'config:modeles:donnees': { ok: true, peutModifier: true, vues: [
        { key: 'devant',   label: 'Face',     src: IMAGE },
        { key: 'derriere', label: 'Derrière', src: '' },
        { key: 'coteG',    label: 'Gauche',   src: IMAGE },
        { key: 'coteD',    label: 'Droit',    src: '' },
      ] },
      'config:mannequins:donnees': { ok: true, peutModifier: true, cleConfiguree: true, mannequins: [
        { id: 'vm_a1', nom: 'Ana',  image: IMAGE },
        { id: 'vm_b2', nom: 'Lia',  image: IMAGE },
      ] } } },
    { nom: 'lecture seule', reponses: { identite: IDENTITE,
      'config:modeles:donnees': { ok: true, peutModifier: false, vues: [
        { key: 'devant',   label: 'Face',     src: IMAGE },
        { key: 'derriere', label: 'Derrière', src: '' },
        { key: 'coteG',    label: 'Gauche',   src: '' },
        { key: 'coteD',    label: 'Droit',    src: '' },
      ] },
      'config:mannequins:donnees': { ok: true, peutModifier: false, cleConfiguree: true, mannequins: [
        { id: 'vm_a1', nom: 'Ana', image: IMAGE },
      ] } } },
    { nom: 'aucun mannequin, clé fal.ai absente', reponses: { identite: IDENTITE,
      'config:modeles:donnees': { ok: true, peutModifier: true, vues: [
        { key: 'devant',   label: 'Face',     src: '' },
        { key: 'derriere', label: 'Derrière', src: '' },
        { key: 'coteG',    label: 'Gauche',   src: '' },
        { key: 'coteD',    label: 'Droit',    src: '' },
      ] },
      'config:mannequins:donnees': { ok: true, peutModifier: true, cleConfiguree: false, mannequins: [] } } },
  ],

  /* ⚠ DEUX CAS D'OUVERTURE, parce que la grille des mannequins a deux visages :
     celui où les portraits existent déjà (on les relit de R2, aucun appel payant)
     et celui où ils n'ont jamais été fabriqués (bouton « Afficher les
     mannequins »). Un seul jeu n'aurait dessiné qu'une des deux branches. */
  'studio.js': (() => {
    const PRESETS = { ok: true, presets: [
      { cle: 'studio-epure',  label: 'Studio épuré',  emoji: '🕊️', desc: 'Fond neutre, lumière douce — l’article seul, net.' }, // label et desc recopiés de photoroom-proxy.php
      { cle: 'fond-blanc',    label: 'Fond blanc',    emoji: '⬜', desc: 'Blanc uni, sans décor.' },
      { cle: 'plage-doree',   label: 'Plage dorée',   emoji: '🏖️', desc: 'Sable, mer, lumière dorée de fin de journée.' },
      { cle: 'beton-chic',    label: 'Béton chic',    emoji: '🏙️', desc: 'Béton clair, urbain minimal, ombre franche.' },
      { cle: 'verdure',       label: 'Verdure',       emoji: '🌿', desc: 'Végétation, lumière naturelle, frais et aéré.' },
      { cle: 'nuit-lumieres', label: 'Nuit lumières', emoji: '🌃', desc: 'Lumières de ville floutées, ambiance éditoriale.' },
    ] };
    const COMPTE = { ok: true, compte: { available: 842, subscription: 1000, plan: 'plus' },
      sandbox: { utilise: 37, quotaMois: 1000, quotaJour: 100, estime: true }, prixEdit: 0.10 };
    /* L'EXPLORATEUR DE PHOTOS (#28). Le jeu porte des photos VARIÉES — une
       déjà traitée, une détourée, une liée à un produit, une en attente de
       téléversement — sans quoi ni les pastilles ni les filtres ne seraient
       jamais dessinés sur autre chose que du vide. */
    /* Un point transparent : assez pour que la balise ait une source valide,
       sans peser. On ne mesure pas l image ici, on mesure QU ELLE ARRIVE. */
    const VIGNETTE = IMAGE;   // à la taille d'une vraie photo (voir IMAGE, 2026-09-30)
    const EXPLO = {
      ok: true, charge: true, peutModifier: true,
      total: 5, trouvees: 5, page: 0, taille: 60, pages: 1,
      photos: [
        { id: 'ph_1', code: 'PH-000101', nom: 'Robe noire — face', apercu: 'https://img.sandriza.com/divers/p1.jpg',
          enAttente: false, isole: true, fond: 'studio', lieId: 'prod_1', lieNom: 'Robe Élégance',
          lieSku: 'ROB-0001', poids: 184320, statut: 'pret', lotId: 'lot_a', lotNom: 'Import du 12 août',
          faits: ['detourage'] },
        { id: 'ph_2', code: 'PH-000102', nom: 'Robe noire — dos', apercu: 'https://img.sandriza.com/divers/p2.jpg',
          enAttente: false, isole: false, fond: '', lieId: 'prod_1', lieNom: 'Robe Élégance',
          lieSku: 'ROB-0001', poids: 201400, statut: 'pret', lotId: 'lot_a', lotNom: 'Import du 12 août',
          faits: [] },
        { id: 'ph_3', code: 'PH-000103', nom: 'Manteau beige', apercu: 'https://img.sandriza.com/divers/p3.jpg',
          enAttente: false, isole: false, fond: '', lieId: null, lieNom: '', lieSku: '',
          poids: 310000, statut: 'pret', lotId: '', lotNom: '', faits: ['humain'] },
        { id: 'ph_4', code: 'PH-000104', nom: 'Foulard gris', apercu: '',
          enAttente: true, isole: false, fond: '', lieId: null, lieNom: '', lieSku: '',
          poids: 0, statut: 'televersement', lotId: '', lotNom: '', faits: [] },
        { id: 'ph_5', code: 'PH-000105', nom: 'Jupe plissée', apercu: 'https://img.sandriza.com/divers/p5.jpg',
          enAttente: false, isole: true, fond: 'plage', lieId: null, lieNom: '', lieSku: '',
          poids: 152000, statut: 'pret', lotId: 'lot_b', lotNom: 'Import du 14 août', faits: ['detourage', 'humain'] },
      ],
      tousLesIds: ['ph_1', 'ph_2', 'ph_3', 'ph_4', 'ph_5'],
      filtres: [
        { cle: 'traitee', nom: 'A déjà reçu un traitement' },
        { cle: 'nonTraitee', nom: 'Jamais traitée' },
        { cle: 'isolee', nom: 'Détourée (fond transparent)' },
        { cle: 'nonIsolee', nom: 'Fond d’origine' },
        { cle: 'liee', nom: 'Rattachée à un produit' },
        { cle: 'orpheline', nom: 'Aucun produit' },
        { cle: 'enAttente', nom: 'Téléversement en cours' },
      ],
      traitements: [
        { cle: 'detourage', nom: 'Détourage' },
        { cle: 'fantome', nom: 'Mannequin retiré' },
        { cle: 'humain', nom: 'Porté par un mannequin' },
      ],
      fonds: ['studio', 'plage'],
      lots: [{ cle: 'lot_a', nom: 'Import du 12 août' }, { cle: 'lot_b', nom: 'Import du 14 août' }],
    };
    /* ⚠ DEUX RECETTES, PAS UNE : avec une seule, on ne verrait pas que le menu
       en liste plusieurs, et l avertissement d ecrasement ne se declenche que
       sur un nom DEJA pris — il lui faut donc de quoi entrer en collision. */
    const RECETTES = { ok: true, recettes: [
      { id: 'rc_a', nom: 'Collection automne — plage dorée', maj: '2026-08-19T10:00:00Z',
        r: { voie: 'fantome', preset: 'plage', modele: 'sophia', pose: '34turn',
             formMode: 'recadrer',
             av: { decor: '', sourire: true, extra: '', fondPrompt: 'warm sand, golden light',
                   fondNegatif: '', fondGraine: '4242', ombreActive: true, ombreIntensite: 0.5,
                   ombreDouceur: 0.6, ombreEtendue: 'medium', ombreDirection: 'frontleft',
                   ombrePose: 'upright', lumiere: '', upActive: true, upMode: 'ai.fast' },
             fil: { logoId: 'lg1', position: 'bd', taille: 18, opacite: 0.75, marge: 4 } } },
      { id: 'rc_b', nom: 'Fiche produit — studio net', maj: '2026-08-18T09:00:00Z',
        r: { voie: 'plat', preset: 'studio', modele: 'sophia', pose: '34turn',
             formMode: 'marges',
             av: { decor: '', sourire: true, extra: '', fondPrompt: '', fondNegatif: '',
                   fondGraine: '', ombreActive: false, ombreIntensite: 0.4, ombreDouceur: 0.7,
                   ombreEtendue: 'medium', ombreDirection: 'front', ombrePose: 'upright',
                   lumiere: '', upActive: false, upMode: 'ai.fast' },
             fil: { logoId: '', position: 'bd', taille: 20, opacite: 0.8, marge: 3 } } },
    ] };
    /* ⚠⚠ LE CAS << explorateur de photos >> EST RETIRE (#30, le 2026-09-19).
       Il ouvrait le Studio en mode 'explorateur', c est-a-dire le SELECTEUR
       INTERNE plein ecran — un ecran qui n existe plus. Un cas qui vise un
       identifiant d ouverture disparu ne rend pas une faute : il dessine
       l ecran par defaut sous le nom de l autre, et l on croit garder une
       couverture qu on a perdue.
       ➡ L ecran qui choisit ce qu on va payer est desormais l EXPLORATEUR, qui
       a sa propre fenetre et ses propres cas ('explorateur.js', plus bas). */
    return [
      {
        nom: 'ecran de depart',
        id: '',
        /* ⚠ CE QUE LE BANDEAU DU PANIER DOIT AVOIR ÉCRIT. `chargerPanier()` part
           AU CHARGEMENT et `panier:lire` n’avait aucune réponse prévue : le faux
           pont rendait `{ ok:true }` sans `photos`, donc PANIER restait vide et
           `panierHtml()` rendait la chaîne VIDE. Tout le bandeau — le compte, la
           rangée de vignettes, le bouton « Traiter en lot » — n’était dessiné par
           aucun banc. */
        exige: ['photos choisies', 'Traiter ces 3 en lot', 'Suivant'],
        reponses: {
          /* ⚠ Forme relevée dans `Photos._panierLireCoeur` et `_photoLigne`
             (assets/js/photos.js) — pas inventée ici. `apercu` doit être NON
             VIDE pour que la vignette se dessine : sans elle la fenêtre pose un
             carré d’attente, et l’on éprouverait l’autre chemin.
             ⚠ IMAGE et non une adresse factice (2026-10-01) : `exemple.test` se
             dessinait en IMAGE CASSÉE, et la capture ne montrait rien de la
             sélection que la refonte venait de rendre plus visible.
             ⚠ TROIS photos, pas une : le bandeau accorde son texte au pluriel
             (« venues », « ces 3 photos »), et un jeu à une seule photo laisserait
             l’accord jamais éprouvé. */
          'panier:lire': {
            ok: true, quand: 1757000000000,
            photos: [
              { id: 'ph_001', code: 'P-1001', nom: 'Robe cintrée — face',
                apercu: IMAGE, enAttente: false, isole: false,
                fond: '', lieId: null, lieNom: '', lieSku: '', poids: 412000, poidsSrc: 980000,
                statut: 'pret', lotId: '', lotNom: '', faits: [] },
              { id: 'ph_002', code: 'P-1002', nom: 'Robe cintrée — dos',
                apercu: IMAGE, enAttente: false, isole: true,
                fond: 'studio-clair', lieId: 'p_0001', lieNom: 'Robe cintrée', lieSku: 'RB-001',
                poids: 388000, poidsSrc: 910000, statut: 'pret', lotId: '', lotNom: '', faits: ['detoure'] },
              { id: 'ph_003', code: 'P-1003', nom: 'Chemisier de soie',
                apercu: IMAGE, enAttente: false, isole: false,
                fond: '', lieId: null, lieNom: '', lieSku: '', poids: 401000, poidsSrc: 955000,
                statut: 'pret', lotId: '', lotNom: '', faits: [] },
            ],
          },
          identite: IDENTITE,
          'studio:presets': PRESETS,
          'studio:compte': COMPTE,
        },
      },
      /* LE STUDIO RATTACHÉ AU PRODUIT (2026-10-19) : ouvert par l'assistant pour la Chemise Walla, rôle « Dos » —
         la barre Produit, la référence couleur (le devant), et, au résultat, le garde-fou de teinte EN ALERTE et le
         bouton « Placer dans la fiche ». Sans ces deux cas, rien de cela n'était dessiné par un banc. */
      {
        nom: 'rattache au produit (assistant)',
        id: '',
        // Ouvert depuis une fiche : l écran SIMPLE (2026-10-20) — les photos, la présentation, « Générer et placer dans la fiche ».
        exige: ['Chemise Walla', 'Générer et placer dans la fiche', 'La présentation'],
        reponses: {
          'panier:lire': { ok: true, quand: 1757000000000, photos: [] },
          identite: IDENTITE, 'studio:presets': PRESETS, 'studio:compte': COMPTE,
          'studio:contexte': { ok: true, contexte: { n: 1, produit: 'p_walla', provisoire: false, nom: 'Chemise Walla', sku: 'HAU-000072',
            devant: IMAGE, dos: '', role: 'dos' } },
        },
      },
      {
        nom: 'rattache au produit — resultat et teinte en alerte',
        id: 'resultat',
        exige: ['Placer dans la fiche'],
        reponses: {
          'panier:lire': { ok: true, quand: 1757000000000, photos: [] },
          identite: IDENTITE, 'studio:presets': PRESETS, 'studio:compte': COMPTE,
          'studio:contexte': { ok: true, contexte: { n: 1, produit: 'p_walla', provisoire: false, nom: 'Chemise Walla', sku: 'HAU-000072',
            devant: IMAGE, dos: '', role: 'dos' } },
          'studio:teinte': { ok: true, resultat: [150, 120, 96], reference: [123, 94, 73], deltaE: 14.2, teinte: 6, meme: true },
        },
      },
      /* ⚠ L'ÉTAT VIDE, QU'AUCUN CAS NE DESSINAIT (2026-10-01). Tous les autres
         ont une sélection ou une photo : l'invitation « Aucune photo choisie »,
         refaite à sa demande, n'était vue par aucune sonde ni aucun banc. */
      {
        nom: 'aucune photo choisie',
        id: '',
        exige: ['Aucune photo choisie', 'Ouvrir l’explorateur'],
        reponses: {
          'panier:lire': { ok: true, quand: 1757000000000, photos: [] },
          identite: IDENTITE,
          'studio:presets': PRESETS,
          'studio:compte': COMPTE,
        },
      },
      /* LES RÉGLAGES AVANCÉS (lot 1 du #29). ⚠ Le panneau est REPLIÉ par défaut :
         sans ces deux cas, il ne serait jamais dessiné ici — le banc n'ouvre pas
         un panneau au clic. Et les deux voies ne partagent presque rien. */
      {
        nom: 'reglages avances — mannequin virtuel',
        id: 'avance',
        reponses: {
          identite: IDENTITE,
          'studio:presets': PRESETS,
          'studio:compte': COMPTE,
        },
      },
      {
        /* ⚠ L'ÉTAT LE PLUS GARNI, À DESSEIN : voie fantôme, ombre réglée à la main
           et agrandissement actif. Les glissières d'ombre, le mode
           d'agrandissement et le bloc de la photo d'intérieur ne sont dessinés
           que là — replié ou ombre décochée, ce code ne serait pas éprouvé. */
        nom: 'reglages avances — fantome, ombre et agrandissement',
        id: 'avance-plein',
        reponses: {
          identite: IDENTITE,
          'studio:presets': PRESETS,
          'studio:compte': COMPTE,
        },
      },
      /* LE SUIVI DES LOTS. ⚠ Il ne s'atteint qu'au CLIC sur « Traitements », et
         le banc ne clique pas : la file, ses jauges, ses boutons de pause et de
         reprise, le détail des échecs et la ligne « mis en pause par le plafond »
         n'étaient dessinés dans AUCUN cas — l'écran d'où l'on arrête cinq cents
         photos en cours de facturation restait hors de tout contrôle.
         Il passe en PLEIN ÉCRAN depuis la refonte : raison de plus de l'éprouver. */
      {
        nom: 'suivi des lots',
        id: 'lots',
        reponses: {
          identite: IDENTITE,
          'studio:presets': PRESETS,
          'studio:compte': COMPTE,
          'lots:etat': {
            ok: true, peutModifier: true, actif: true,
            resume: { id: 'lot_1', nom: 'Collection automne', fait: 14, total: 500, enFile: 1 },
            lots: [
              { id: 'lot_1', nom: 'Collection automne', quoi: 'humain',
                quoiLibelle: 'Porté par un mannequin', etat: 'encours', priorite: 1,
                total: 500, faits: 12, echecs: 2, restants: 486,
                courant: { id: 'ph_15', code: 'PH-000115', nom: 'Robe noire — face' },
                creeLe: '2026-08-18T13:00:00Z', finLe: '', motifPause: '',
                detailEchecs: [
                  { nom: 'Foulard gris', detail: 'image illisible (fichier tronqué)' },
                  { nom: 'Jupe plissée', detail: 'le service a refusé : aucun vêtement détecté' },
                ] },
              /* ⚠ CELUI-CI PORTE « motifPause » : « en pause » sans raison se lit
                 comme un arrêt qu'on aurait demandé, et l'on cliquerait
                 « Reprendre » en boucle sur un plafond qui ne bougera pas. */
              { id: 'lot_2', nom: 'Manteaux — détourage', quoi: 'detourage',
                quoiLibelle: 'Détourage', etat: 'pause', priorite: 0,
                total: 120, faits: 40, echecs: 0, restants: 80, courant: null,
                creeLe: '2026-08-18T12:00:00Z', finLe: '',
                motifPause: 'plafond mensuel de dépense atteint (250,00 $)',
                detailEchecs: [] },
              { id: 'lot_3', nom: 'Accessoires', quoi: 'fantome',
                quoiLibelle: 'Mannequin retiré', etat: 'file', priorite: 0,
                total: 30, faits: 0, echecs: 0, restants: 30, courant: null,
                creeLe: '2026-08-18T13:30:00Z', finLe: '', motifPause: '', detailEchecs: [] },
              { id: 'lot_4', nom: 'Import du 12 août', quoi: 'detourage',
                quoiLibelle: 'Détourage', etat: 'fini', priorite: 0,
                total: 60, faits: 60, echecs: 0, restants: 0, courant: null,
                creeLe: '2026-08-17T09:00:00Z', finLe: '2026-08-17T09:40:00Z',
                motifPause: '', detailEchecs: [] },
              { id: 'lot_5', nom: 'Essai annulé', quoi: 'humain',
                quoiLibelle: 'Porté par un mannequin', etat: 'arrete', priorite: 0,
                total: 10, faits: 3, echecs: 0, restants: 7, courant: null,
                creeLe: '2026-08-16T15:00:00Z', finLe: '', motifPause: '', detailEchecs: [] },
            ],
          },
          'session:activite': { ok: true },
        },
      },
      /* LE VOLET DU RÉSULTAT, GARNI (lot 3a). ⚠ Il n'existe qu'APRÈS un vrai
         traitement — donc après un clic ET un appel facturé. Le banc ne clique
         pas et ne paie pas : le comparateur avant/après, ses deux bascules, les
         quatre avis du service (aperçu filigrané, décor refusé, réglages
         ignorés, note d'agrandissement), les dimensions et les deux boutons
         n'étaient dessinés dans AUCUN cas. Le mode « resultat » pose une photo
         et un résultat témoins, tous deux inertes (une image d'un pixel). */
      /* LE FILIGRANE (lot 3c). Section repliee : sans identifiant d'ouverture, la
         grille de logos, les neuf ancrages et les trois glissieres ne seraient
         dessines nulle part. */
      {
        nom: 'filigrane, logos et ancrages',
        id: 'filigrane',
        reponses: {
          identite: IDENTITE,
          'studio:presets': PRESETS,
          'studio:compte': COMPTE,
          'studio:logos': { ok: true, logos: [
            { id: 'lg1', nom: 'Sandriza noir', image: 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7' },
            { id: 'lg2', nom: 'Sandriza blanc', image: 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7' },
          ] },
          'session:activite': { ok: true },
        },
      },
      /* LES RECETTES (lot 3d). ⚠ La BARRE se voit dans tous les cas — elle n a
         rien de replie —, mais le VOILE d enregistrement n existe qu apres un
         clic sur « Enregistrer… », et le banc ne clique pas. C est pourtant la
         que se decide un ECRASEMENT, donc une perte : le champ pre-rempli,
         l avertissement « elle sera remplacee » et les deux boutons seraient
         restes hors de tout controle. */
      {
        nom: 'recettes — barre garnie et voile d enregistrement',
        id: 'recettes',
        reponses: {
          identite: IDENTITE,
          'studio:presets': PRESETS,
          'studio:compte': COMPTE,
          'studio:recettes': RECETTES,
          'session:activite': { ok: true },
        },
      },
      {
        nom: 'volet du resultat, comparateur avant-apres',
        id: 'resultat',
        reponses: {
          identite: IDENTITE,
          'studio:presets': PRESETS,
          'studio:compte': COMPTE,
          'session:activite': { ok: true },
        },
      },
    ];
  })(),

  'comptable.js': [
    {
      nom: 'exercices garnis',
      id: '',
      reponses: {
        'comptable:donnees': {
          ok: true, annee: 2026, annees: [2026, 2025, 2024, 2023, 2022, 2021],
          peutEcrire: true,
          contacts: [
            { name: 'Julie Bergeron', firm: 'Bergeron CPA inc.',
              email: 'julie@bergeroncpa.ca', phone: '514-555-0142', note: 'Dossier TPS/TVQ' },
            { name: 'Marc Lavoie', firm: 'Groupe Fiscalité Québec',
              email: 'marc.lavoie@gfq.ca', phone: '', note: '' },
          ],
          partages: [
            { token: 'part_2026', url: 'https://adm.sandriza.com/accountant.php?t=part_2026',
              label: 'Exercice 2026', periode: '2026', destinataire: 'julie@bergeroncpa.ca',
              creeLe: '2026-08-09T14:00:00Z', expireLe: '2026-08-16T14:00:00Z', expire: false },
            { token: 'part_2025', url: 'https://adm.sandriza.com/accountant.php?t=part_2025',
              label: 'Exercice 2025', periode: '2025',
              destinataire: 'julie@bergeroncpa.ca, marc.lavoie@gfq.ca',
              creeLe: '2026-03-01T14:00:00Z', expireLe: '2026-03-08T14:00:00Z', expire: true },
          ],
        },
        identite: IDENTITE,
      },
    },
    {
      nom: 'nouveau lien',
      id: 'nouveau',
      reponses: {
        'comptable:donnees': {
          ok: true, annee: 2026, annees: [2026, 2025, 2024], peutEcrire: true,
          contacts: [
            { name: 'Julie Bergeron', firm: 'Bergeron CPA inc.',
              email: 'julie@bergeroncpa.ca', phone: '514-555-0142', note: '' },
          ],
          partages: [],
        },
        identite: IDENTITE,
      },
    },
    {
      nom: 'carnet',
      id: 'carnet',
      reponses: {
        'comptable:donnees': {
          ok: true, annee: 2026, annees: [2026, 2025, 2024], peutEcrire: true,
          contacts: [
            { name: 'Julie Bergeron', firm: 'Bergeron CPA inc.',
              email: 'julie@bergeroncpa.ca', phone: '514-555-0142', note: 'Dossier TPS/TVQ' },
            { name: 'Marc Lavoie', firm: '', email: 'marc.lavoie@gfq.ca', phone: '', note: '' },
          ],
          partages: [],
        },
        identite: IDENTITE,
      },
    },
    {
      nom: 'aucun partage',
      id: '',
      reponses: {
        'comptable:donnees': { ok: true, annee: 2026, annees: [2026], peutEcrire: true,
          contacts: [], partages: [] },
        identite: IDENTITE,
      },
    },
  ],

  // ── RAPPORTS ET BUDGET (compta:donnees) ────────────────────────────────────
  // ⚠ FORME RÉELLE, PAS RECOPIÉE À LA MAIN : ces réponses ont été PRODUITES en
  // exécutant le vrai `Compta.rapportCoeur` (assets/js/compta.js, avec
  // expenses.js pour les postes) dans une VM Node, sur un jeu plausible — une
  // boutique de mode, 2025 complet et 2026 jusqu'en septembre, 124 commandes,
  // 5 retours, un budget 2026 —, puis complétées comme le fait `comptaDonnees`
  // (pont.js) : `anneesDisponibles` et `peutEcrire`. Généré le 2026-09-29.
  // Si `rapportCoeur` change de forme, ce jeu se REPRODUIT, il ne se retouche pas.
  // QUATRE cas : un par onglet (la fenêtre ne simule aucun clic : `id` est
  // l'onglet d'ouverture), et le budget ABSENT en lecture seule — l'avertissement
  // « aucun-budget » et l'onglet sans ses boutons d'écriture.
  'comptabilite.js': (function(){
    var R2026 = {"ok":true,"annees":[2026],"resultats":[{"annee":2026,"nbCommandes":60,"nbRemboursements":3,"ventesBrutes":15175,"rabais":577.2,"retoursMarchandise":267,"ventesNettes":14330.8,"livraison":284.9,"retoursLivraison":0,"revenuTotal":14615.7,"coutMarchandises":5447,"unitesVendues":112,"unitesSansCout":11,"produitsSansCout":["Foulard imprimé"],"coutComplet":false,"margeBrute":9168.7,"margePct":62.73,"depensesParCategorie":{"loyer":5400,"web":351,"telecom":558.9000000000001,"livraison":560.25,"pub":1040,"emballage":426.90000000000003,"assurance":1260,"honoraires":950,"repas":86.5,"bureau":73.2,"interets":38.5},"depensesExploitation":10745.25,"achatsMarchandise":5200,"fraisPaiement":0,"chargesTotal":10745.25,"resultatNet":-1576.55,"tpsPayee":732.41,"tvqPayee":1460.98,"mois":[{"mois":1,"commandes":6,"ventesNettes":1310.9,"revenu":1323.85,"coutMarchandises":538,"margeBrute":785.85,"depenses":887.85,"resultat":-102},{"mois":2,"commandes":5,"ventesNettes":1240,"revenu":1252.95,"coutMarchandises":442,"margeBrute":810.95,"depenses":2363.4,"resultat":-1552.45},{"mois":3,"commandes":7,"ventesNettes":1615.3,"revenu":1641.2,"coutMarchandises":592,"margeBrute":1049.2,"depenses":701.1,"resultat":348.1},{"mois":4,"commandes":6,"ventesNettes":1188.95,"revenu":1240.75,"coutMarchandises":441,"margeBrute":799.75,"depenses":2097.85,"resultat":-1298.1},{"mois":5,"commandes":9,"ventesNettes":2407.95,"revenu":2446.8,"coutMarchandises":913,"margeBrute":1533.8,"depenses":916.6,"resultat":617.2},{"mois":6,"commandes":7,"ventesNettes":1709.15,"revenu":1722.1,"coutMarchandises":685,"margeBrute":1037.1,"depenses":1047.6,"resultat":-10.5},{"mois":7,"commandes":6,"ventesNettes":1427.3,"revenu":1479.1,"coutMarchandises":546,"margeBrute":933.1,"depenses":887.85,"resultat":45.25},{"mois":8,"commandes":8,"ventesNettes":1731.8,"revenu":1783.6,"coutMarchandises":653,"margeBrute":1130.6,"depenses":1103.4,"resultat":27.2},{"mois":9,"commandes":6,"ventesNettes":1699.45,"revenu":1725.35,"coutMarchandises":637,"margeBrute":1088.35,"depenses":739.6,"resultat":348.75},{"mois":10,"commandes":0,"ventesNettes":0,"revenu":0,"coutMarchandises":0,"margeBrute":0,"depenses":0,"resultat":0},{"mois":11,"commandes":0,"ventesNettes":0,"revenu":0,"coutMarchandises":0,"margeBrute":0,"depenses":0,"resultat":0},{"mois":12,"commandes":0,"ventesNettes":0,"revenu":0,"coutMarchandises":0,"margeBrute":0,"depenses":0,"resultat":0}],"fraisConnus":false}],"comparaison":{"annees":[2026],"resultats":[{"annee":2026,"nbCommandes":60,"nbRemboursements":3,"ventesBrutes":15175,"rabais":577.2,"retoursMarchandise":267,"ventesNettes":14330.8,"livraison":284.9,"retoursLivraison":0,"revenuTotal":14615.7,"coutMarchandises":5447,"unitesVendues":112,"unitesSansCout":11,"produitsSansCout":["Foulard imprimé"],"coutComplet":false,"margeBrute":9168.7,"margePct":62.73,"depensesParCategorie":{"loyer":5400,"web":351,"telecom":558.9000000000001,"livraison":560.25,"pub":1040,"emballage":426.90000000000003,"assurance":1260,"honoraires":950,"repas":86.5,"bureau":73.2,"interets":38.5},"depensesExploitation":10745.25,"achatsMarchandise":5200,"fraisPaiement":0,"chargesTotal":10745.25,"resultatNet":-1576.55,"tpsPayee":732.41,"tvqPayee":1460.98,"mois":[{"mois":1,"commandes":6,"ventesNettes":1310.9,"revenu":1323.85,"coutMarchandises":538,"margeBrute":785.85,"depenses":887.85,"resultat":-102},{"mois":2,"commandes":5,"ventesNettes":1240,"revenu":1252.95,"coutMarchandises":442,"margeBrute":810.95,"depenses":2363.4,"resultat":-1552.45},{"mois":3,"commandes":7,"ventesNettes":1615.3,"revenu":1641.2,"coutMarchandises":592,"margeBrute":1049.2,"depenses":701.1,"resultat":348.1},{"mois":4,"commandes":6,"ventesNettes":1188.95,"revenu":1240.75,"coutMarchandises":441,"margeBrute":799.75,"depenses":2097.85,"resultat":-1298.1},{"mois":5,"commandes":9,"ventesNettes":2407.95,"revenu":2446.8,"coutMarchandises":913,"margeBrute":1533.8,"depenses":916.6,"resultat":617.2},{"mois":6,"commandes":7,"ventesNettes":1709.15,"revenu":1722.1,"coutMarchandises":685,"margeBrute":1037.1,"depenses":1047.6,"resultat":-10.5},{"mois":7,"commandes":6,"ventesNettes":1427.3,"revenu":1479.1,"coutMarchandises":546,"margeBrute":933.1,"depenses":887.85,"resultat":45.25},{"mois":8,"commandes":8,"ventesNettes":1731.8,"revenu":1783.6,"coutMarchandises":653,"margeBrute":1130.6,"depenses":1103.4,"resultat":27.2},{"mois":9,"commandes":6,"ventesNettes":1699.45,"revenu":1725.35,"coutMarchandises":637,"margeBrute":1088.35,"depenses":739.6,"resultat":348.75},{"mois":10,"commandes":0,"ventesNettes":0,"revenu":0,"coutMarchandises":0,"margeBrute":0,"depenses":0,"resultat":0},{"mois":11,"commandes":0,"ventesNettes":0,"revenu":0,"coutMarchandises":0,"margeBrute":0,"depenses":0,"resultat":0},{"mois":12,"commandes":0,"ventesNettes":0,"revenu":0,"coutMarchandises":0,"margeBrute":0,"depenses":0,"resultat":0}],"fraisConnus":false}],"variations":[],"cumul":{"revenuTotal":14615.7,"ventesNettes":14330.8,"coutMarchandises":5447,"margeBrute":9168.7,"depensesExploitation":10745.25,"chargesTotal":10745.25,"resultatNet":-1576.55,"nbCommandes":60},"champs":["revenuTotal","ventesNettes","coutMarchandises","margeBrute","depensesExploitation","chargesTotal","resultatNet","nbCommandes"]},"budget":{"annee":2026,"postes":{"_revenu":[1680,1440,1920,2400,2640,2160,1920,2160,2400,2640,3360,4080],"_cmv":[630,540,720,900,990,810,720,810,900,990,1260,1530],"loyer":[600,600,600,600,600,600,600,600,600,600,600,600],"web":[39,39,39,39,39,39,39,39,39,39,39,39],"telecom":[62,62,62,62,62,62,62,62,62,62,62,62],"pub":[0,400,0,400,0,400,0,400,0,600,800,800],"livraison":[65,65,65,65,65,65,65,65,65,65,65,65],"emballage":[50,50,50,50,50,50,50,50,50,50,50,50],"assurance":[0,1300,0,0,0,0,0,0,0,0,0,0],"honoraires":[0,0,0,900,0,0,0,0,0,0,0,0]}},"ecart":{"jusquAuMois":9,"lignes":[{"cle":"_revenu","label":"Revenu (ventes nettes + livraison)","sens":"revenu","prevu":18720,"reel":14615.7,"ecart":-4104.3,"ecartPct":-21.92,"favorable":false,"budgete":true},{"cle":"_cmv","label":"Coût des marchandises vendues","sens":"charge","prevu":7020,"reel":5447,"ecart":-1573,"ecartPct":-22.41,"favorable":true,"budgete":true},{"cle":"assurance","label":"Assurances","sens":"charge","prevu":1300,"reel":1260,"ecart":-40,"ecartPct":-3.08,"favorable":true,"budgete":true,"partiel":true},{"cle":"bureau","label":"Fournitures et frais de bureau","sens":"charge","prevu":0,"reel":73.2,"ecart":73.2,"ecartPct":null,"favorable":null,"budgete":false,"partiel":true},{"cle":"emballage","label":"Emballage et fournitures d'expédition","sens":"charge","prevu":450,"reel":426.9,"ecart":-23.1,"ecartPct":-5.13,"favorable":true,"budgete":true,"partiel":true},{"cle":"honoraires","label":"Honoraires professionnels","sens":"charge","prevu":900,"reel":950,"ecart":50,"ecartPct":5.56,"favorable":false,"budgete":true,"partiel":true},{"cle":"interets","label":"Intérêts et frais bancaires","sens":"charge","prevu":0,"reel":38.5,"ecart":38.5,"ecartPct":null,"favorable":null,"budgete":false,"partiel":true},{"cle":"livraison","label":"Livraison, transport, messagerie","sens":"charge","prevu":585,"reel":560.25,"ecart":-24.75,"ecartPct":-4.23,"favorable":true,"budgete":true,"partiel":true},{"cle":"loyer","label":"Loyer","sens":"charge","prevu":5400,"reel":5400,"ecart":0,"ecartPct":0,"favorable":true,"budgete":true,"partiel":true},{"cle":"pub","label":"Publicité","sens":"charge","prevu":1600,"reel":1040,"ecart":-560,"ecartPct":-35,"favorable":true,"budgete":true,"partiel":true},{"cle":"repas","label":"Repas et représentation (50 %)","sens":"charge","prevu":0,"reel":86.5,"ecart":86.5,"ecartPct":null,"favorable":null,"budgete":false,"partiel":true},{"cle":"telecom","label":"Télécom, électricité (services)","sens":"charge","prevu":558,"reel":558.9,"ecart":0.9,"ecartPct":0.16,"favorable":false,"budgete":true,"partiel":true},{"cle":"web","label":"Site web, logiciels (SaaS)","sens":"charge","prevu":351,"reel":351,"ecart":0,"ecartPct":0,"favorable":true,"budgete":true,"partiel":true}],"chargesPrevu":18164,"chargesReel":16192.25,"chargesEcart":-1971.75,"aucunBudget":false},"moisCourant":9,"postes":[{"cle":"_revenu","libelle":"Revenu (ventes nettes + livraison)","libelleEn":"Revenue (net sales + shipping)","sens":"revenu"},{"cle":"_cmv","libelle":"Coût des marchandises vendues","libelleEn":"Cost of goods sold","sens":"charge"},{"cle":"pub","libelle":"Publicité","libelleEn":"Advertising","sens":"charge","ligne":"8521"},{"cle":"repas","libelle":"Repas et représentation (50 %)","libelleEn":"Meals and entertainment (50%)","sens":"charge","ligne":"8523"},{"cle":"assurance","libelle":"Assurances","libelleEn":"Insurance","sens":"charge","ligne":"8690"},{"cle":"interets","libelle":"Intérêts et frais bancaires","libelleEn":"Interest and bank charges","sens":"charge","ligne":"8710"},{"cle":"bureau","libelle":"Fournitures et frais de bureau","libelleEn":"Office expenses and supplies","sens":"charge","ligne":"8811"},{"cle":"honoraires","libelle":"Honoraires professionnels","libelleEn":"Professional fees","sens":"charge","ligne":"8860"},{"cle":"gestion","libelle":"Frais de gestion et administration","libelleEn":"Management and administration fees","sens":"charge","ligne":"8871"},{"cle":"loyer","libelle":"Loyer","libelleEn":"Rent","sens":"charge","ligne":"8910"},{"cle":"entretien","libelle":"Entretien et réparations","libelleEn":"Maintenance and repairs","sens":"charge","ligne":"8960"},{"cle":"salaires","libelle":"Salaires et avantages","libelleEn":"Salaries and benefits","sens":"charge","ligne":"9060"},{"cle":"deplacement","libelle":"Frais de déplacement","libelleEn":"Travel expenses","sens":"charge","ligne":"9200"},{"cle":"telecom","libelle":"Télécom, électricité (services)","libelleEn":"Telephone and utilities","sens":"charge","ligne":"9220"},{"cle":"livraison","libelle":"Livraison, transport, messagerie","libelleEn":"Delivery, freight and courier","sens":"charge","ligne":"9275"},{"cle":"vehicule","libelle":"Frais de véhicule à moteur","libelleEn":"Motor vehicle expenses","sens":"charge","ligne":"9281"},{"cle":"emballage","libelle":"Emballage et fournitures d'expédition","libelleEn":"Packaging and shipping supplies","sens":"charge","ligne":"8810"},{"cle":"web","libelle":"Site web, logiciels (SaaS)","libelleEn":"Website and software (SaaS)","sens":"charge","ligne":"9270"},{"cle":"autre","libelle":"Autres dépenses","libelleEn":"Other expenses","sens":"charge","ligne":"9270"}],"avertissements":[{"code":"cout-inconnu","annee":2026,"nombre":11,"produits":["Foulard imprimé"]},{"code":"frais-inconnus","annee":2026}],"limite":"apports-prets-amortissement-paie-absents","anneesDisponibles":[2026,2025],"peutEcrire":true};
    var RCOMP = {"ok":true,"annees":[2025,2026],"resultats":[{"annee":2025,"nbCommandes":64,"nbRemboursements":2,"ventesBrutes":18008,"rabais":478.2,"retoursMarchandise":268,"ventesNettes":17261.8,"livraison":116.55,"retoursLivraison":0,"revenuTotal":17378.35,"coutMarchandises":6486,"unitesVendues":130,"unitesSansCout":13,"produitsSansCout":["Foulard imprimé"],"coutComplet":false,"margeBrute":10892.35,"margePct":62.68,"depensesParCategorie":{"loyer":6900,"web":468,"telecom":745.2000000000002,"livraison":747,"pub":1320,"emballage":569.2,"assurance":1260,"honoraires":950,"repas":86.5,"bureau":73.2},"depensesExploitation":13119.1,"achatsMarchandise":8500,"fraisPaiement":612.4,"chargesTotal":13731.5,"resultatNet":-2839.15,"tpsPayee":1018.05,"tvqPayee":2030.83,"mois":[{"mois":1,"commandes":3,"ventesNettes":565,"revenu":590.9,"coutMarchandises":200,"margeBrute":390.9,"depenses":862.85,"resultat":-471.95},{"mois":2,"commandes":3,"ventesNettes":703.15,"revenu":716.1,"coutMarchandises":268,"margeBrute":448.1,"depenses":2298.4,"resultat":-1850.3},{"mois":3,"commandes":5,"ventesNettes":984.15,"revenu":997.1,"coutMarchandises":363,"margeBrute":634.1,"depenses":676.1,"resultat":-42},{"mois":4,"commandes":5,"ventesNettes":1112.65,"revenu":1125.6,"coutMarchandises":425,"margeBrute":700.6,"depenses":2032.85,"resultat":-1332.25},{"mois":5,"commandes":6,"ventesNettes":1212.45,"revenu":1238.35,"coutMarchandises":441,"margeBrute":797.35,"depenses":891.6,"resultat":-94.25},{"mois":6,"commandes":5,"ventesNettes":1460.8,"revenu":1460.8,"coutMarchandises":556,"margeBrute":904.8,"depenses":982.6,"resultat":-77.8},{"mois":7,"commandes":4,"ventesNettes":1120,"revenu":1120,"coutMarchandises":399,"margeBrute":721,"depenses":862.85,"resultat":-141.85},{"mois":8,"commandes":3,"ventesNettes":665,"revenu":665,"coutMarchandises":253,"margeBrute":412,"depenses":1038.4,"resultat":-626.4},{"mois":9,"commandes":6,"ventesNettes":1437,"revenu":1437,"coutMarchandises":501,"margeBrute":936,"depenses":676.1,"resultat":259.9},{"mois":10,"commandes":6,"ventesNettes":2687,"revenu":2687,"coutMarchandises":1035,"margeBrute":1652,"depenses":1082.85,"resultat":569.15},{"mois":11,"commandes":8,"ventesNettes":1832.9,"revenu":1858.8,"coutMarchandises":701,"margeBrute":1157.8,"depenses":818.4,"resultat":339.4},{"mois":12,"commandes":10,"ventesNettes":3481.7,"revenu":3481.7,"coutMarchandises":1344,"margeBrute":2137.7,"depenses":896.1,"resultat":1241.6}],"fraisConnus":true},{"annee":2026,"nbCommandes":60,"nbRemboursements":3,"ventesBrutes":15175,"rabais":577.2,"retoursMarchandise":267,"ventesNettes":14330.8,"livraison":284.9,"retoursLivraison":0,"revenuTotal":14615.7,"coutMarchandises":5447,"unitesVendues":112,"unitesSansCout":11,"produitsSansCout":["Foulard imprimé"],"coutComplet":false,"margeBrute":9168.7,"margePct":62.73,"depensesParCategorie":{"loyer":5400,"web":351,"telecom":558.9000000000001,"livraison":560.25,"pub":1040,"emballage":426.90000000000003,"assurance":1260,"honoraires":950,"repas":86.5,"bureau":73.2,"interets":38.5},"depensesExploitation":10745.25,"achatsMarchandise":5200,"fraisPaiement":0,"chargesTotal":10745.25,"resultatNet":-1576.55,"tpsPayee":732.41,"tvqPayee":1460.98,"mois":[{"mois":1,"commandes":6,"ventesNettes":1310.9,"revenu":1323.85,"coutMarchandises":538,"margeBrute":785.85,"depenses":887.85,"resultat":-102},{"mois":2,"commandes":5,"ventesNettes":1240,"revenu":1252.95,"coutMarchandises":442,"margeBrute":810.95,"depenses":2363.4,"resultat":-1552.45},{"mois":3,"commandes":7,"ventesNettes":1615.3,"revenu":1641.2,"coutMarchandises":592,"margeBrute":1049.2,"depenses":701.1,"resultat":348.1},{"mois":4,"commandes":6,"ventesNettes":1188.95,"revenu":1240.75,"coutMarchandises":441,"margeBrute":799.75,"depenses":2097.85,"resultat":-1298.1},{"mois":5,"commandes":9,"ventesNettes":2407.95,"revenu":2446.8,"coutMarchandises":913,"margeBrute":1533.8,"depenses":916.6,"resultat":617.2},{"mois":6,"commandes":7,"ventesNettes":1709.15,"revenu":1722.1,"coutMarchandises":685,"margeBrute":1037.1,"depenses":1047.6,"resultat":-10.5},{"mois":7,"commandes":6,"ventesNettes":1427.3,"revenu":1479.1,"coutMarchandises":546,"margeBrute":933.1,"depenses":887.85,"resultat":45.25},{"mois":8,"commandes":8,"ventesNettes":1731.8,"revenu":1783.6,"coutMarchandises":653,"margeBrute":1130.6,"depenses":1103.4,"resultat":27.2},{"mois":9,"commandes":6,"ventesNettes":1699.45,"revenu":1725.35,"coutMarchandises":637,"margeBrute":1088.35,"depenses":739.6,"resultat":348.75},{"mois":10,"commandes":0,"ventesNettes":0,"revenu":0,"coutMarchandises":0,"margeBrute":0,"depenses":0,"resultat":0},{"mois":11,"commandes":0,"ventesNettes":0,"revenu":0,"coutMarchandises":0,"margeBrute":0,"depenses":0,"resultat":0},{"mois":12,"commandes":0,"ventesNettes":0,"revenu":0,"coutMarchandises":0,"margeBrute":0,"depenses":0,"resultat":0}],"fraisConnus":false}],"comparaison":{"annees":[2025,2026],"resultats":[{"annee":2025,"nbCommandes":64,"nbRemboursements":2,"ventesBrutes":18008,"rabais":478.2,"retoursMarchandise":268,"ventesNettes":17261.8,"livraison":116.55,"retoursLivraison":0,"revenuTotal":17378.35,"coutMarchandises":6486,"unitesVendues":130,"unitesSansCout":13,"produitsSansCout":["Foulard imprimé"],"coutComplet":false,"margeBrute":10892.35,"margePct":62.68,"depensesParCategorie":{"loyer":6900,"web":468,"telecom":745.2000000000002,"livraison":747,"pub":1320,"emballage":569.2,"assurance":1260,"honoraires":950,"repas":86.5,"bureau":73.2},"depensesExploitation":13119.1,"achatsMarchandise":8500,"fraisPaiement":612.4,"chargesTotal":13731.5,"resultatNet":-2839.15,"tpsPayee":1018.05,"tvqPayee":2030.83,"mois":[{"mois":1,"commandes":3,"ventesNettes":565,"revenu":590.9,"coutMarchandises":200,"margeBrute":390.9,"depenses":862.85,"resultat":-471.95},{"mois":2,"commandes":3,"ventesNettes":703.15,"revenu":716.1,"coutMarchandises":268,"margeBrute":448.1,"depenses":2298.4,"resultat":-1850.3},{"mois":3,"commandes":5,"ventesNettes":984.15,"revenu":997.1,"coutMarchandises":363,"margeBrute":634.1,"depenses":676.1,"resultat":-42},{"mois":4,"commandes":5,"ventesNettes":1112.65,"revenu":1125.6,"coutMarchandises":425,"margeBrute":700.6,"depenses":2032.85,"resultat":-1332.25},{"mois":5,"commandes":6,"ventesNettes":1212.45,"revenu":1238.35,"coutMarchandises":441,"margeBrute":797.35,"depenses":891.6,"resultat":-94.25},{"mois":6,"commandes":5,"ventesNettes":1460.8,"revenu":1460.8,"coutMarchandises":556,"margeBrute":904.8,"depenses":982.6,"resultat":-77.8},{"mois":7,"commandes":4,"ventesNettes":1120,"revenu":1120,"coutMarchandises":399,"margeBrute":721,"depenses":862.85,"resultat":-141.85},{"mois":8,"commandes":3,"ventesNettes":665,"revenu":665,"coutMarchandises":253,"margeBrute":412,"depenses":1038.4,"resultat":-626.4},{"mois":9,"commandes":6,"ventesNettes":1437,"revenu":1437,"coutMarchandises":501,"margeBrute":936,"depenses":676.1,"resultat":259.9},{"mois":10,"commandes":6,"ventesNettes":2687,"revenu":2687,"coutMarchandises":1035,"margeBrute":1652,"depenses":1082.85,"resultat":569.15},{"mois":11,"commandes":8,"ventesNettes":1832.9,"revenu":1858.8,"coutMarchandises":701,"margeBrute":1157.8,"depenses":818.4,"resultat":339.4},{"mois":12,"commandes":10,"ventesNettes":3481.7,"revenu":3481.7,"coutMarchandises":1344,"margeBrute":2137.7,"depenses":896.1,"resultat":1241.6}],"fraisConnus":true},{"annee":2026,"nbCommandes":60,"nbRemboursements":3,"ventesBrutes":15175,"rabais":577.2,"retoursMarchandise":267,"ventesNettes":14330.8,"livraison":284.9,"retoursLivraison":0,"revenuTotal":14615.7,"coutMarchandises":5447,"unitesVendues":112,"unitesSansCout":11,"produitsSansCout":["Foulard imprimé"],"coutComplet":false,"margeBrute":9168.7,"margePct":62.73,"depensesParCategorie":{"loyer":5400,"web":351,"telecom":558.9000000000001,"livraison":560.25,"pub":1040,"emballage":426.90000000000003,"assurance":1260,"honoraires":950,"repas":86.5,"bureau":73.2,"interets":38.5},"depensesExploitation":10745.25,"achatsMarchandise":5200,"fraisPaiement":0,"chargesTotal":10745.25,"resultatNet":-1576.55,"tpsPayee":732.41,"tvqPayee":1460.98,"mois":[{"mois":1,"commandes":6,"ventesNettes":1310.9,"revenu":1323.85,"coutMarchandises":538,"margeBrute":785.85,"depenses":887.85,"resultat":-102},{"mois":2,"commandes":5,"ventesNettes":1240,"revenu":1252.95,"coutMarchandises":442,"margeBrute":810.95,"depenses":2363.4,"resultat":-1552.45},{"mois":3,"commandes":7,"ventesNettes":1615.3,"revenu":1641.2,"coutMarchandises":592,"margeBrute":1049.2,"depenses":701.1,"resultat":348.1},{"mois":4,"commandes":6,"ventesNettes":1188.95,"revenu":1240.75,"coutMarchandises":441,"margeBrute":799.75,"depenses":2097.85,"resultat":-1298.1},{"mois":5,"commandes":9,"ventesNettes":2407.95,"revenu":2446.8,"coutMarchandises":913,"margeBrute":1533.8,"depenses":916.6,"resultat":617.2},{"mois":6,"commandes":7,"ventesNettes":1709.15,"revenu":1722.1,"coutMarchandises":685,"margeBrute":1037.1,"depenses":1047.6,"resultat":-10.5},{"mois":7,"commandes":6,"ventesNettes":1427.3,"revenu":1479.1,"coutMarchandises":546,"margeBrute":933.1,"depenses":887.85,"resultat":45.25},{"mois":8,"commandes":8,"ventesNettes":1731.8,"revenu":1783.6,"coutMarchandises":653,"margeBrute":1130.6,"depenses":1103.4,"resultat":27.2},{"mois":9,"commandes":6,"ventesNettes":1699.45,"revenu":1725.35,"coutMarchandises":637,"margeBrute":1088.35,"depenses":739.6,"resultat":348.75},{"mois":10,"commandes":0,"ventesNettes":0,"revenu":0,"coutMarchandises":0,"margeBrute":0,"depenses":0,"resultat":0},{"mois":11,"commandes":0,"ventesNettes":0,"revenu":0,"coutMarchandises":0,"margeBrute":0,"depenses":0,"resultat":0},{"mois":12,"commandes":0,"ventesNettes":0,"revenu":0,"coutMarchandises":0,"margeBrute":0,"depenses":0,"resultat":0}],"fraisConnus":false}],"variations":[{"de":2025,"a":2026,"champs":{"revenuTotal":{"avant":17378.35,"apres":14615.7,"ecart":-2762.65,"pct":-15.9},"ventesNettes":{"avant":17261.8,"apres":14330.8,"ecart":-2931,"pct":-16.98},"coutMarchandises":{"avant":6486,"apres":5447,"ecart":-1039,"pct":-16.02},"margeBrute":{"avant":10892.35,"apres":9168.7,"ecart":-1723.65,"pct":-15.82},"depensesExploitation":{"avant":13119.1,"apres":10745.25,"ecart":-2373.85,"pct":-18.09},"chargesTotal":{"avant":13731.5,"apres":10745.25,"ecart":-2986.25,"pct":-21.75},"resultatNet":{"avant":-2839.15,"apres":-1576.55,"ecart":1262.6,"pct":44.47},"nbCommandes":{"avant":64,"apres":60,"ecart":-4,"pct":-6.25}}}],"cumul":{"revenuTotal":31994.05,"ventesNettes":31592.6,"coutMarchandises":11933,"margeBrute":20061.05,"depensesExploitation":23864.35,"chargesTotal":24476.75,"resultatNet":-4415.7,"nbCommandes":124},"champs":["revenuTotal","ventesNettes","coutMarchandises","margeBrute","depensesExploitation","chargesTotal","resultatNet","nbCommandes"]},"budget":{"annee":2026,"postes":{"_revenu":[1680,1440,1920,2400,2640,2160,1920,2160,2400,2640,3360,4080],"_cmv":[630,540,720,900,990,810,720,810,900,990,1260,1530],"loyer":[600,600,600,600,600,600,600,600,600,600,600,600],"web":[39,39,39,39,39,39,39,39,39,39,39,39],"telecom":[62,62,62,62,62,62,62,62,62,62,62,62],"pub":[0,400,0,400,0,400,0,400,0,600,800,800],"livraison":[65,65,65,65,65,65,65,65,65,65,65,65],"emballage":[50,50,50,50,50,50,50,50,50,50,50,50],"assurance":[0,1300,0,0,0,0,0,0,0,0,0,0],"honoraires":[0,0,0,900,0,0,0,0,0,0,0,0]}},"ecart":{"jusquAuMois":9,"lignes":[{"cle":"_revenu","label":"Revenu (ventes nettes + livraison)","sens":"revenu","prevu":18720,"reel":14615.7,"ecart":-4104.3,"ecartPct":-21.92,"favorable":false,"budgete":true},{"cle":"_cmv","label":"Coût des marchandises vendues","sens":"charge","prevu":7020,"reel":5447,"ecart":-1573,"ecartPct":-22.41,"favorable":true,"budgete":true},{"cle":"assurance","label":"Assurances","sens":"charge","prevu":1300,"reel":1260,"ecart":-40,"ecartPct":-3.08,"favorable":true,"budgete":true,"partiel":true},{"cle":"bureau","label":"Fournitures et frais de bureau","sens":"charge","prevu":0,"reel":73.2,"ecart":73.2,"ecartPct":null,"favorable":null,"budgete":false,"partiel":true},{"cle":"emballage","label":"Emballage et fournitures d'expédition","sens":"charge","prevu":450,"reel":426.9,"ecart":-23.1,"ecartPct":-5.13,"favorable":true,"budgete":true,"partiel":true},{"cle":"honoraires","label":"Honoraires professionnels","sens":"charge","prevu":900,"reel":950,"ecart":50,"ecartPct":5.56,"favorable":false,"budgete":true,"partiel":true},{"cle":"interets","label":"Intérêts et frais bancaires","sens":"charge","prevu":0,"reel":38.5,"ecart":38.5,"ecartPct":null,"favorable":null,"budgete":false,"partiel":true},{"cle":"livraison","label":"Livraison, transport, messagerie","sens":"charge","prevu":585,"reel":560.25,"ecart":-24.75,"ecartPct":-4.23,"favorable":true,"budgete":true,"partiel":true},{"cle":"loyer","label":"Loyer","sens":"charge","prevu":5400,"reel":5400,"ecart":0,"ecartPct":0,"favorable":true,"budgete":true,"partiel":true},{"cle":"pub","label":"Publicité","sens":"charge","prevu":1600,"reel":1040,"ecart":-560,"ecartPct":-35,"favorable":true,"budgete":true,"partiel":true},{"cle":"repas","label":"Repas et représentation (50 %)","sens":"charge","prevu":0,"reel":86.5,"ecart":86.5,"ecartPct":null,"favorable":null,"budgete":false,"partiel":true},{"cle":"telecom","label":"Télécom, électricité (services)","sens":"charge","prevu":558,"reel":558.9,"ecart":0.9,"ecartPct":0.16,"favorable":false,"budgete":true,"partiel":true},{"cle":"web","label":"Site web, logiciels (SaaS)","sens":"charge","prevu":351,"reel":351,"ecart":0,"ecartPct":0,"favorable":true,"budgete":true,"partiel":true}],"chargesPrevu":18164,"chargesReel":16192.25,"chargesEcart":-1971.75,"aucunBudget":false},"moisCourant":9,"postes":[{"cle":"_revenu","libelle":"Revenu (ventes nettes + livraison)","libelleEn":"Revenue (net sales + shipping)","sens":"revenu"},{"cle":"_cmv","libelle":"Coût des marchandises vendues","libelleEn":"Cost of goods sold","sens":"charge"},{"cle":"pub","libelle":"Publicité","libelleEn":"Advertising","sens":"charge","ligne":"8521"},{"cle":"repas","libelle":"Repas et représentation (50 %)","libelleEn":"Meals and entertainment (50%)","sens":"charge","ligne":"8523"},{"cle":"assurance","libelle":"Assurances","libelleEn":"Insurance","sens":"charge","ligne":"8690"},{"cle":"interets","libelle":"Intérêts et frais bancaires","libelleEn":"Interest and bank charges","sens":"charge","ligne":"8710"},{"cle":"bureau","libelle":"Fournitures et frais de bureau","libelleEn":"Office expenses and supplies","sens":"charge","ligne":"8811"},{"cle":"honoraires","libelle":"Honoraires professionnels","libelleEn":"Professional fees","sens":"charge","ligne":"8860"},{"cle":"gestion","libelle":"Frais de gestion et administration","libelleEn":"Management and administration fees","sens":"charge","ligne":"8871"},{"cle":"loyer","libelle":"Loyer","libelleEn":"Rent","sens":"charge","ligne":"8910"},{"cle":"entretien","libelle":"Entretien et réparations","libelleEn":"Maintenance and repairs","sens":"charge","ligne":"8960"},{"cle":"salaires","libelle":"Salaires et avantages","libelleEn":"Salaries and benefits","sens":"charge","ligne":"9060"},{"cle":"deplacement","libelle":"Frais de déplacement","libelleEn":"Travel expenses","sens":"charge","ligne":"9200"},{"cle":"telecom","libelle":"Télécom, électricité (services)","libelleEn":"Telephone and utilities","sens":"charge","ligne":"9220"},{"cle":"livraison","libelle":"Livraison, transport, messagerie","libelleEn":"Delivery, freight and courier","sens":"charge","ligne":"9275"},{"cle":"vehicule","libelle":"Frais de véhicule à moteur","libelleEn":"Motor vehicle expenses","sens":"charge","ligne":"9281"},{"cle":"emballage","libelle":"Emballage et fournitures d'expédition","libelleEn":"Packaging and shipping supplies","sens":"charge","ligne":"8810"},{"cle":"web","libelle":"Site web, logiciels (SaaS)","libelleEn":"Website and software (SaaS)","sens":"charge","ligne":"9270"},{"cle":"autre","libelle":"Autres dépenses","libelleEn":"Other expenses","sens":"charge","ligne":"9270"}],"avertissements":[{"code":"cout-inconnu","annee":2025,"nombre":13,"produits":["Foulard imprimé"]},{"code":"cout-inconnu","annee":2026,"nombre":11,"produits":["Foulard imprimé"]},{"code":"frais-inconnus","annee":2026}],"limite":"apports-prets-amortissement-paie-absents","anneesDisponibles":[2026,2025],"peutEcrire":true};
    var RSANS = {"ok":true,"annees":[2026],"resultats":[{"annee":2026,"nbCommandes":60,"nbRemboursements":3,"ventesBrutes":15175,"rabais":577.2,"retoursMarchandise":267,"ventesNettes":14330.8,"livraison":284.9,"retoursLivraison":0,"revenuTotal":14615.7,"coutMarchandises":5447,"unitesVendues":112,"unitesSansCout":11,"produitsSansCout":["Foulard imprimé"],"coutComplet":false,"margeBrute":9168.7,"margePct":62.73,"depensesParCategorie":{"loyer":5400,"web":351,"telecom":558.9000000000001,"livraison":560.25,"pub":1040,"emballage":426.90000000000003,"assurance":1260,"honoraires":950,"repas":86.5,"bureau":73.2,"interets":38.5},"depensesExploitation":10745.25,"achatsMarchandise":5200,"fraisPaiement":0,"chargesTotal":10745.25,"resultatNet":-1576.55,"tpsPayee":732.41,"tvqPayee":1460.98,"mois":[{"mois":1,"commandes":6,"ventesNettes":1310.9,"revenu":1323.85,"coutMarchandises":538,"margeBrute":785.85,"depenses":887.85,"resultat":-102},{"mois":2,"commandes":5,"ventesNettes":1240,"revenu":1252.95,"coutMarchandises":442,"margeBrute":810.95,"depenses":2363.4,"resultat":-1552.45},{"mois":3,"commandes":7,"ventesNettes":1615.3,"revenu":1641.2,"coutMarchandises":592,"margeBrute":1049.2,"depenses":701.1,"resultat":348.1},{"mois":4,"commandes":6,"ventesNettes":1188.95,"revenu":1240.75,"coutMarchandises":441,"margeBrute":799.75,"depenses":2097.85,"resultat":-1298.1},{"mois":5,"commandes":9,"ventesNettes":2407.95,"revenu":2446.8,"coutMarchandises":913,"margeBrute":1533.8,"depenses":916.6,"resultat":617.2},{"mois":6,"commandes":7,"ventesNettes":1709.15,"revenu":1722.1,"coutMarchandises":685,"margeBrute":1037.1,"depenses":1047.6,"resultat":-10.5},{"mois":7,"commandes":6,"ventesNettes":1427.3,"revenu":1479.1,"coutMarchandises":546,"margeBrute":933.1,"depenses":887.85,"resultat":45.25},{"mois":8,"commandes":8,"ventesNettes":1731.8,"revenu":1783.6,"coutMarchandises":653,"margeBrute":1130.6,"depenses":1103.4,"resultat":27.2},{"mois":9,"commandes":6,"ventesNettes":1699.45,"revenu":1725.35,"coutMarchandises":637,"margeBrute":1088.35,"depenses":739.6,"resultat":348.75},{"mois":10,"commandes":0,"ventesNettes":0,"revenu":0,"coutMarchandises":0,"margeBrute":0,"depenses":0,"resultat":0},{"mois":11,"commandes":0,"ventesNettes":0,"revenu":0,"coutMarchandises":0,"margeBrute":0,"depenses":0,"resultat":0},{"mois":12,"commandes":0,"ventesNettes":0,"revenu":0,"coutMarchandises":0,"margeBrute":0,"depenses":0,"resultat":0}],"fraisConnus":false}],"comparaison":{"annees":[2026],"resultats":[{"annee":2026,"nbCommandes":60,"nbRemboursements":3,"ventesBrutes":15175,"rabais":577.2,"retoursMarchandise":267,"ventesNettes":14330.8,"livraison":284.9,"retoursLivraison":0,"revenuTotal":14615.7,"coutMarchandises":5447,"unitesVendues":112,"unitesSansCout":11,"produitsSansCout":["Foulard imprimé"],"coutComplet":false,"margeBrute":9168.7,"margePct":62.73,"depensesParCategorie":{"loyer":5400,"web":351,"telecom":558.9000000000001,"livraison":560.25,"pub":1040,"emballage":426.90000000000003,"assurance":1260,"honoraires":950,"repas":86.5,"bureau":73.2,"interets":38.5},"depensesExploitation":10745.25,"achatsMarchandise":5200,"fraisPaiement":0,"chargesTotal":10745.25,"resultatNet":-1576.55,"tpsPayee":732.41,"tvqPayee":1460.98,"mois":[{"mois":1,"commandes":6,"ventesNettes":1310.9,"revenu":1323.85,"coutMarchandises":538,"margeBrute":785.85,"depenses":887.85,"resultat":-102},{"mois":2,"commandes":5,"ventesNettes":1240,"revenu":1252.95,"coutMarchandises":442,"margeBrute":810.95,"depenses":2363.4,"resultat":-1552.45},{"mois":3,"commandes":7,"ventesNettes":1615.3,"revenu":1641.2,"coutMarchandises":592,"margeBrute":1049.2,"depenses":701.1,"resultat":348.1},{"mois":4,"commandes":6,"ventesNettes":1188.95,"revenu":1240.75,"coutMarchandises":441,"margeBrute":799.75,"depenses":2097.85,"resultat":-1298.1},{"mois":5,"commandes":9,"ventesNettes":2407.95,"revenu":2446.8,"coutMarchandises":913,"margeBrute":1533.8,"depenses":916.6,"resultat":617.2},{"mois":6,"commandes":7,"ventesNettes":1709.15,"revenu":1722.1,"coutMarchandises":685,"margeBrute":1037.1,"depenses":1047.6,"resultat":-10.5},{"mois":7,"commandes":6,"ventesNettes":1427.3,"revenu":1479.1,"coutMarchandises":546,"margeBrute":933.1,"depenses":887.85,"resultat":45.25},{"mois":8,"commandes":8,"ventesNettes":1731.8,"revenu":1783.6,"coutMarchandises":653,"margeBrute":1130.6,"depenses":1103.4,"resultat":27.2},{"mois":9,"commandes":6,"ventesNettes":1699.45,"revenu":1725.35,"coutMarchandises":637,"margeBrute":1088.35,"depenses":739.6,"resultat":348.75},{"mois":10,"commandes":0,"ventesNettes":0,"revenu":0,"coutMarchandises":0,"margeBrute":0,"depenses":0,"resultat":0},{"mois":11,"commandes":0,"ventesNettes":0,"revenu":0,"coutMarchandises":0,"margeBrute":0,"depenses":0,"resultat":0},{"mois":12,"commandes":0,"ventesNettes":0,"revenu":0,"coutMarchandises":0,"margeBrute":0,"depenses":0,"resultat":0}],"fraisConnus":false}],"variations":[],"cumul":{"revenuTotal":14615.7,"ventesNettes":14330.8,"coutMarchandises":5447,"margeBrute":9168.7,"depensesExploitation":10745.25,"chargesTotal":10745.25,"resultatNet":-1576.55,"nbCommandes":60},"champs":["revenuTotal","ventesNettes","coutMarchandises","margeBrute","depensesExploitation","chargesTotal","resultatNet","nbCommandes"]},"budget":{"annee":2026,"postes":{}},"ecart":{"jusquAuMois":9,"lignes":[{"cle":"_revenu","label":"Revenu (ventes nettes + livraison)","sens":"revenu","prevu":0,"reel":14615.7,"ecart":14615.7,"ecartPct":null,"favorable":null,"budgete":false},{"cle":"_cmv","label":"Coût des marchandises vendues","sens":"charge","prevu":0,"reel":5447,"ecart":5447,"ecartPct":null,"favorable":null,"budgete":false},{"cle":"assurance","label":"Assurances","sens":"charge","prevu":0,"reel":1260,"ecart":1260,"ecartPct":null,"favorable":null,"budgete":false,"partiel":true},{"cle":"bureau","label":"Fournitures et frais de bureau","sens":"charge","prevu":0,"reel":73.2,"ecart":73.2,"ecartPct":null,"favorable":null,"budgete":false,"partiel":true},{"cle":"emballage","label":"Emballage et fournitures d'expédition","sens":"charge","prevu":0,"reel":426.9,"ecart":426.9,"ecartPct":null,"favorable":null,"budgete":false,"partiel":true},{"cle":"honoraires","label":"Honoraires professionnels","sens":"charge","prevu":0,"reel":950,"ecart":950,"ecartPct":null,"favorable":null,"budgete":false,"partiel":true},{"cle":"interets","label":"Intérêts et frais bancaires","sens":"charge","prevu":0,"reel":38.5,"ecart":38.5,"ecartPct":null,"favorable":null,"budgete":false,"partiel":true},{"cle":"livraison","label":"Livraison, transport, messagerie","sens":"charge","prevu":0,"reel":560.25,"ecart":560.25,"ecartPct":null,"favorable":null,"budgete":false,"partiel":true},{"cle":"loyer","label":"Loyer","sens":"charge","prevu":0,"reel":5400,"ecart":5400,"ecartPct":null,"favorable":null,"budgete":false,"partiel":true},{"cle":"pub","label":"Publicité","sens":"charge","prevu":0,"reel":1040,"ecart":1040,"ecartPct":null,"favorable":null,"budgete":false,"partiel":true},{"cle":"repas","label":"Repas et représentation (50 %)","sens":"charge","prevu":0,"reel":86.5,"ecart":86.5,"ecartPct":null,"favorable":null,"budgete":false,"partiel":true},{"cle":"telecom","label":"Télécom, électricité (services)","sens":"charge","prevu":0,"reel":558.9,"ecart":558.9,"ecartPct":null,"favorable":null,"budgete":false,"partiel":true},{"cle":"web","label":"Site web, logiciels (SaaS)","sens":"charge","prevu":0,"reel":351,"ecart":351,"ecartPct":null,"favorable":null,"budgete":false,"partiel":true}],"chargesPrevu":0,"chargesReel":16192.25,"chargesEcart":16192.25,"aucunBudget":true},"moisCourant":9,"postes":[{"cle":"_revenu","libelle":"Revenu (ventes nettes + livraison)","libelleEn":"Revenue (net sales + shipping)","sens":"revenu"},{"cle":"_cmv","libelle":"Coût des marchandises vendues","libelleEn":"Cost of goods sold","sens":"charge"},{"cle":"pub","libelle":"Publicité","libelleEn":"Advertising","sens":"charge","ligne":"8521"},{"cle":"repas","libelle":"Repas et représentation (50 %)","libelleEn":"Meals and entertainment (50%)","sens":"charge","ligne":"8523"},{"cle":"assurance","libelle":"Assurances","libelleEn":"Insurance","sens":"charge","ligne":"8690"},{"cle":"interets","libelle":"Intérêts et frais bancaires","libelleEn":"Interest and bank charges","sens":"charge","ligne":"8710"},{"cle":"bureau","libelle":"Fournitures et frais de bureau","libelleEn":"Office expenses and supplies","sens":"charge","ligne":"8811"},{"cle":"honoraires","libelle":"Honoraires professionnels","libelleEn":"Professional fees","sens":"charge","ligne":"8860"},{"cle":"gestion","libelle":"Frais de gestion et administration","libelleEn":"Management and administration fees","sens":"charge","ligne":"8871"},{"cle":"loyer","libelle":"Loyer","libelleEn":"Rent","sens":"charge","ligne":"8910"},{"cle":"entretien","libelle":"Entretien et réparations","libelleEn":"Maintenance and repairs","sens":"charge","ligne":"8960"},{"cle":"salaires","libelle":"Salaires et avantages","libelleEn":"Salaries and benefits","sens":"charge","ligne":"9060"},{"cle":"deplacement","libelle":"Frais de déplacement","libelleEn":"Travel expenses","sens":"charge","ligne":"9200"},{"cle":"telecom","libelle":"Télécom, électricité (services)","libelleEn":"Telephone and utilities","sens":"charge","ligne":"9220"},{"cle":"livraison","libelle":"Livraison, transport, messagerie","libelleEn":"Delivery, freight and courier","sens":"charge","ligne":"9275"},{"cle":"vehicule","libelle":"Frais de véhicule à moteur","libelleEn":"Motor vehicle expenses","sens":"charge","ligne":"9281"},{"cle":"emballage","libelle":"Emballage et fournitures d'expédition","libelleEn":"Packaging and shipping supplies","sens":"charge","ligne":"8810"},{"cle":"web","libelle":"Site web, logiciels (SaaS)","libelleEn":"Website and software (SaaS)","sens":"charge","ligne":"9270"},{"cle":"autre","libelle":"Autres dépenses","libelleEn":"Other expenses","sens":"charge","ligne":"9270"}],"avertissements":[{"code":"cout-inconnu","annee":2026,"nombre":11,"produits":["Foulard imprimé"]},{"code":"frais-inconnus","annee":2026},{"code":"aucun-budget","annee":2026}],"limite":"apports-prets-amortissement-paie-absents","anneesDisponibles":[2026,2025],"peutEcrire":false};
    var ecr = { 'compta:budgetEcrire': { ok: true, budget: R2026.budget },
      /* (7.66.0 du site) La pastille des exercices clos et le bouton de l’administrateur général. */
      'compta:cloturesDonnees': { ok: true, superadmin: true,
        clotures: { '2025': { date: '2025-12-31', par: 'sa1', le: '2026-03-02T15:04:00Z' } } },
      'compta:cloturer': { ok: true, clotures: { '2025': { date: '2025-12-31', par: 'sa1', le: '2026-03-02T15:04:00Z' } } } };
    var cas = function(nom, id, donnees){ return { nom: nom, id: id,
      reponses: Object.assign({ 'compta:donnees': donnees, identite: IDENTITE }, ecr) }; };
    return [
      cas('rapports résultats 2026', '', R2026),
      cas('rapports comparer 2025-2026', 'comparer', RCOMP),
      cas('rapports budget 2026', 'budget', R2026),
      cas('rapports budget absent, lecture seule', 'budget', RSANS),
    ];
  })(),

  // ── LIVRE DE COMPTES (compta:livreDonnees) ─────────────────────────────────
  // ⚠ FORME RÉELLE, PRODUITE comme ci-dessus : le vrai `GrandLivre.livreCoeur`
  // (grandlivre.js, sur compta.js et expenses.js) pour l'exercice 2026 — mêmes
  // commandes, retours et dépenses, plus trois écritures manuelles (apport,
  // retrait, frais bancaires) —, complété comme `comptaLivreDonnees`.
  // La balance balance, le bilan balance, le rapprochement concorde ; les
  // avertissements (coût inconnu, frais inconnus, sans solde d'ouverture) sont
  // ceux que le vrai moteur lève sur ces données.
  // CINQ cas : un par onglet, pour la même raison qu'aux rapports.
  'livre.js': (function(){
    var L2026 = {"ok":true,"annee":2026,"comptes":[{"code":"1000","nom":"Encaisse","type":"actif","sens":"debit"},{"code":"1200","nom":"Stock de marchandises","type":"actif","sens":"debit"},{"code":"1300","nom":"TPS et TVQ à recevoir (CTI/RTI)","type":"actif","sens":"debit"},{"code":"2300","nom":"TPS à remettre","type":"passif","sens":"credit"},{"code":"2310","nom":"TVQ à remettre","type":"passif","sens":"credit"},{"code":"3000","nom":"Capital du propriétaire","type":"capitaux","sens":"credit"},{"code":"3100","nom":"Apports du propriétaire","type":"capitaux","sens":"credit"},{"code":"3200","nom":"Retraits du propriétaire","type":"capitaux","sens":"debit"},{"code":"4000","nom":"Ventes de marchandises","type":"produit","sens":"credit"},{"code":"4010","nom":"Rabais accordés","type":"produit","sens":"debit"},{"code":"4020","nom":"Retours et remboursements","type":"produit","sens":"debit"},{"code":"4100","nom":"Revenus de livraison","type":"produit","sens":"credit"},{"code":"5000","nom":"Coût des marchandises vendues","type":"charge","sens":"debit"},{"code":"5900","nom":"Frais d’encaissement","type":"charge","sens":"debit"},{"code":"CH-pub","nom":"Publicité","type":"charge","sens":"debit","ligne":"8521"},{"code":"CH-repas","nom":"Repas et représentation (50 %)","type":"charge","sens":"debit","ligne":"8523"},{"code":"CH-assurance","nom":"Assurances","type":"charge","sens":"debit","ligne":"8690"},{"code":"CH-interets","nom":"Intérêts et frais bancaires","type":"charge","sens":"debit","ligne":"8710"},{"code":"CH-bureau","nom":"Fournitures et frais de bureau","type":"charge","sens":"debit","ligne":"8811"},{"code":"CH-honoraires","nom":"Honoraires professionnels","type":"charge","sens":"debit","ligne":"8860"},{"code":"CH-gestion","nom":"Frais de gestion et administration","type":"charge","sens":"debit","ligne":"8871"},{"code":"CH-loyer","nom":"Loyer","type":"charge","sens":"debit","ligne":"8910"},{"code":"CH-entretien","nom":"Entretien et réparations","type":"charge","sens":"debit","ligne":"8960"},{"code":"CH-salaires","nom":"Salaires et avantages","type":"charge","sens":"debit","ligne":"9060"},{"code":"CH-deplacement","nom":"Frais de déplacement","type":"charge","sens":"debit","ligne":"9200"},{"code":"CH-telecom","nom":"Télécom, électricité (services)","type":"charge","sens":"debit","ligne":"9220"},{"code":"CH-livraison","nom":"Livraison, transport, messagerie","type":"charge","sens":"debit","ligne":"9275"},{"code":"CH-vehicule","nom":"Frais de véhicule à moteur","type":"charge","sens":"debit","ligne":"9281"},{"code":"CH-emballage","nom":"Emballage et fournitures d'expédition","type":"charge","sens":"debit","ligne":"8810"},{"code":"CH-web","nom":"Site web, logiciels (SaaS)","type":"charge","sens":"debit","ligne":"9270"},{"code":"CH-autre","nom":"Autres dépenses","type":"charge","sens":"debit","ligne":"9270"}],"journal":[{"date":"2026-01-01","libelle":"Dépense — loyer","lignes":[{"compte":"CH-loyer","debit":600,"credit":0,"note":""},{"compte":"1300","debit":89.85,"credit":0,"note":""},{"compte":"1000","debit":0,"credit":689.85,"note":""}],"total":689.85,"source":"depense","ref":"exp_57"},{"date":"2026-01-02","libelle":"Apport du propriétaire — fonds de roulement","lignes":[{"compte":"1000","debit":5000,"credit":0,"note":""},{"compte":"3100","debit":0,"credit":5000,"note":""}],"total":5000,"source":"manuelle","ref":"ec_mh1a2b"},{"date":"2026-01-05","libelle":"Dépense — web","lignes":[{"compte":"CH-web","debit":39,"credit":0,"note":""},{"compte":"1300","debit":5.84,"credit":0,"note":""},{"compte":"1000","debit":0,"credit":44.84,"note":""}],"total":44.84,"source":"depense","ref":"exp_58"},{"date":"2026-01-06","libelle":"Vente SZ-1071","lignes":[{"compte":"1000","debit":282.43,"credit":0,"note":""},{"compte":"4000","debit":0,"credit":289,"note":""},{"compte":"4010","debit":43.35,"credit":0,"note":""},{"compte":"2300","debit":0,"credit":12.28,"note":""},{"compte":"2310","debit":0,"credit":24.5,"note":""}],"total":325.78,"source":"vente","ref":"ord_2026_1071"},{"date":"2026-01-06","libelle":"Coût des marchandises — SZ-1071","lignes":[{"compte":"5000","debit":112,"credit":0,"note":""},{"compte":"1200","debit":0,"credit":112,"note":""}],"total":112,"source":"cmv","ref":"ord_2026_1071"},{"date":"2026-01-08","libelle":"Dépense — livraison","lignes":[{"compte":"CH-livraison","debit":186.75,"credit":0,"note":""},{"compte":"1300","debit":27.97,"credit":0,"note":""},{"compte":"1000","debit":0,"credit":214.72,"note":""}],"total":214.72,"source":"depense","ref":"exp_60"},{"date":"2026-01-10","libelle":"Vente SZ-1070","lignes":[{"compte":"1000","debit":205.81,"credit":0,"note":""},{"compte":"4000","debit":0,"credit":179,"note":""},{"compte":"2300","debit":0,"credit":8.95,"note":""},{"compte":"2310","debit":0,"credit":17.86,"note":""}],"total":205.81,"source":"vente","ref":"ord_2026_1070"},{"date":"2026-01-10","libelle":"Coût des marchandises — SZ-1070","lignes":[{"compte":"5000","debit":71,"credit":0,"note":""},{"compte":"1200","debit":0,"credit":71,"note":""}],"total":71,"source":"cmv","ref":"ord_2026_1070"},{"date":"2026-01-11","libelle":"Vente SZ-1073","lignes":[{"compte":"1000","debit":251.16,"credit":0,"note":""},{"compte":"4000","debit":0,"credit":257,"note":""},{"compte":"4010","debit":38.55,"credit":0,"note":""},{"compte":"2300","debit":0,"credit":10.92,"note":""},{"compte":"2310","debit":0,"credit":21.79,"note":""}],"total":289.71,"source":"vente","ref":"ord_2026_1073"},{"date":"2026-01-11","libelle":"Coût des marchandises — SZ-1073","lignes":[{"compte":"5000","debit":90,"credit":0,"note":""},{"compte":"1200","debit":0,"credit":90,"note":""}],"total":90,"source":"cmv","ref":"ord_2026_1073"},{"date":"2026-01-12","libelle":"Dépense — telecom","lignes":[{"compte":"CH-telecom","debit":62.1,"credit":0,"note":""},{"compte":"1300","debit":9.3,"credit":0,"note":""},{"compte":"1000","debit":0,"credit":71.4,"note":""}],"total":71.4,"source":"depense","ref":"exp_59"},{"date":"2026-01-13","libelle":"Vente SZ-1072","lignes":[{"compte":"1000","debit":364.47,"credit":0,"note":""},{"compte":"4000","debit":0,"credit":317,"note":""},{"compte":"2300","debit":0,"credit":15.85,"note":""},{"compte":"2310","debit":0,"credit":31.62,"note":""}],"total":364.47,"source":"vente","ref":"ord_2026_1072"},{"date":"2026-01-13","libelle":"Coût des marchandises — SZ-1072","lignes":[{"compte":"5000","debit":115,"credit":0,"note":""},{"compte":"1200","debit":0,"credit":115,"note":""}],"total":115,"source":"cmv","ref":"ord_2026_1072"},{"date":"2026-01-16","libelle":"Vente SZ-1069","lignes":[{"compte":"1000","debit":117.22,"credit":0,"note":""},{"compte":"4000","debit":0,"credit":89,"note":""},{"compte":"4100","debit":0,"credit":12.95,"note":""},{"compte":"2300","debit":0,"credit":5.1,"note":""},{"compte":"2310","debit":0,"credit":10.17,"note":""}],"total":117.22,"source":"vente","ref":"ord_2026_1069"},{"date":"2026-01-16","libelle":"Coût des marchandises — SZ-1069","lignes":[{"compte":"5000","debit":31,"credit":0,"note":""},{"compte":"1200","debit":0,"credit":31,"note":""}],"total":31,"source":"cmv","ref":"ord_2026_1069"},{"date":"2026-01-21","libelle":"Vente SZ-1074","lignes":[{"compte":"1000","debit":301,"credit":0,"note":""},{"compte":"4000","debit":0,"credit":308,"note":""},{"compte":"4010","debit":46.2,"credit":0,"note":""},{"compte":"2300","debit":0,"credit":13.09,"note":""},{"compte":"2310","debit":0,"credit":26.11,"note":""}],"total":347.2,"source":"vente","ref":"ord_2026_1074"},{"date":"2026-01-21","libelle":"Coût des marchandises — SZ-1074","lignes":[{"compte":"5000","debit":119,"credit":0,"note":""},{"compte":"1200","debit":0,"credit":119,"note":""}],"total":119,"source":"cmv","ref":"ord_2026_1074"},{"date":"2026-02-01","libelle":"Vente SZ-1076","lignes":[{"compte":"1000","debit":446.1,"credit":0,"note":""},{"compte":"4000","debit":0,"credit":388,"note":""},{"compte":"2300","debit":0,"credit":19.4,"note":""},{"compte":"2310","debit":0,"credit":38.7,"note":""}],"total":446.1,"source":"vente","ref":"ord_2026_1076"},{"date":"2026-02-01","libelle":"Coût des marchandises — SZ-1076","lignes":[{"compte":"5000","debit":148,"credit":0,"note":""},{"compte":"1200","debit":0,"credit":148,"note":""}],"total":148,"source":"cmv","ref":"ord_2026_1076"},{"date":"2026-02-01","libelle":"Dépense — loyer","lignes":[{"compte":"CH-loyer","debit":600,"credit":0,"note":""},{"compte":"1300","debit":89.85,"credit":0,"note":""},{"compte":"1000","debit":0,"credit":689.85,"note":""}],"total":689.85,"source":"depense","ref":"exp_61"},{"date":"2026-02-05","libelle":"Dépense — web","lignes":[{"compte":"CH-web","debit":39,"credit":0,"note":""},{"compte":"1300","debit":5.84,"credit":0,"note":""},{"compte":"1000","debit":0,"credit":44.84,"note":""}],"total":44.84,"source":"depense","ref":"exp_62"},{"date":"2026-02-10","libelle":"Vente SZ-1078","lignes":[{"compte":"1000","debit":387.47,"credit":0,"note":""},{"compte":"4000","debit":0,"credit":337,"note":""},{"compte":"2300","debit":0,"credit":16.85,"note":""},{"compte":"2310","debit":0,"credit":33.62,"note":""}],"total":387.47,"source":"vente","ref":"ord_2026_1078"},{"date":"2026-02-10","libelle":"Coût des marchandises — SZ-1078","lignes":[{"compte":"5000","debit":125,"credit":0,"note":""},{"compte":"1200","debit":0,"credit":125,"note":""}],"total":125,"source":"cmv","ref":"ord_2026_1078"},{"date":"2026-02-12","libelle":"Remboursement SZ-1072","lignes":[{"compte":"4020","debit":99,"credit":0,"note":""},{"compte":"2300","debit":4.95,"credit":0,"note":""},{"compte":"2310","debit":9.88,"credit":0,"note":""},{"compte":"1000","debit":0,"credit":113.83,"note":""}],"total":113.83,"source":"remboursement","ref":"rf_SZ-1072"},{"date":"2026-02-12","libelle":"Retour au stock — SZ-1072","lignes":[{"compte":"1200","debit":36,"credit":0,"note":""},{"compte":"5000","debit":0,"credit":36,"note":""}],"total":36,"source":"cmv-retour","ref":"rf_SZ-1072"},{"date":"2026-02-12","libelle":"Dépense — telecom","lignes":[{"compte":"CH-telecom","debit":62.1,"credit":0,"note":""},{"compte":"1300","debit":9.3,"credit":0,"note":""},{"compte":"1000","debit":0,"credit":71.4,"note":""}],"total":71.4,"source":"depense","ref":"exp_63"},{"date":"2026-02-14","libelle":"Dépense — assurance","lignes":[{"compte":"CH-assurance","debit":1260,"credit":0,"note":""},{"compte":"1000","debit":0,"credit":1260,"note":""}],"total":1260,"source":"depense","ref":"exp_94"},{"date":"2026-02-15","libelle":"Dépense — pub","lignes":[{"compte":"CH-pub","debit":260,"credit":0,"note":""},{"compte":"1300","debit":38.94,"credit":0,"note":""},{"compte":"1000","debit":0,"credit":298.94,"note":""}],"total":298.94,"source":"depense","ref":"exp_64"},{"date":"2026-02-20","libelle":"Vente SZ-1077","lignes":[{"compte":"1000","debit":250.65,"credit":0,"note":""},{"compte":"4000","debit":0,"credit":218,"note":""},{"compte":"2300","debit":0,"credit":10.9,"note":""},{"compte":"2310","debit":0,"credit":21.75,"note":""}],"total":250.65,"source":"vente","ref":"ord_2026_1077"},{"date":"2026-02-20","libelle":"Coût des marchandises — SZ-1077","lignes":[{"compte":"5000","debit":71,"credit":0,"note":""},{"compte":"1200","debit":0,"credit":71,"note":""}],"total":71,"source":"cmv","ref":"ord_2026_1077"},{"date":"2026-02-20","libelle":"Dépense — emballage","lignes":[{"compte":"CH-emballage","debit":142.3,"credit":0,"note":""},{"compte":"1300","debit":21.31,"credit":0,"note":""},{"compte":"1000","debit":0,"credit":163.61,"note":""}],"total":163.61,"source":"depense","ref":"exp_65"},{"date":"2026-02-22","libelle":"Vente SZ-1075","lignes":[{"compte":"1000","debit":150.56,"credit":0,"note":""},{"compte":"4000","debit":0,"credit":118,"note":""},{"compte":"4100","debit":0,"credit":12.95,"note":""},{"compte":"2300","debit":0,"credit":6.55,"note":""},{"compte":"2310","debit":0,"credit":13.06,"note":""}],"total":150.56,"source":"vente","ref":"ord_2026_1075"},{"date":"2026-02-22","libelle":"Coût des marchandises — SZ-1075","lignes":[{"compte":"5000","debit":27,"credit":0,"note":""},{"compte":"1200","debit":0,"credit":27,"note":""}],"total":27,"source":"cmv","ref":"ord_2026_1075"},{"date":"2026-02-26","libelle":"Vente SZ-1079","lignes":[{"compte":"1000","debit":319.63,"credit":0,"note":""},{"compte":"4000","debit":0,"credit":278,"note":""},{"compte":"2300","debit":0,"credit":13.9,"note":""},{"compte":"2310","debit":0,"credit":27.73,"note":""}],"total":319.63,"source":"vente","ref":"ord_2026_1079"},{"date":"2026-02-26","libelle":"Coût des marchandises — SZ-1079","lignes":[{"compte":"5000","debit":107,"credit":0,"note":""},{"compte":"1200","debit":0,"credit":107,"note":""}],"total":107,"source":"cmv","ref":"ord_2026_1079"},{"date":"2026-03-01","libelle":"Dépense — loyer","lignes":[{"compte":"CH-loyer","debit":600,"credit":0,"note":""},{"compte":"1300","debit":89.85,"credit":0,"note":""},{"compte":"1000","debit":0,"credit":689.85,"note":""}],"total":689.85,"source":"depense","ref":"exp_66"},{"date":"2026-03-03","libelle":"Vente SZ-1083","lignes":[{"compte":"1000","debit":332.28,"credit":0,"note":""},{"compte":"4000","debit":0,"credit":289,"note":""},{"compte":"2300","debit":0,"credit":14.45,"note":""},{"compte":"2310","debit":0,"credit":28.83,"note":""}],"total":332.28,"source":"vente","ref":"ord_2026_1083"},{"date":"2026-03-03","libelle":"Coût des marchandises — SZ-1083","lignes":[{"compte":"5000","debit":112,"credit":0,"note":""},{"compte":"1200","debit":0,"credit":112,"note":""}],"total":112,"source":"cmv","ref":"ord_2026_1083"},{"date":"2026-03-03","libelle":"Achat de marchandise — stock","lignes":[{"compte":"1200","debit":2800,"credit":0,"note":""},{"compte":"1300","debit":419.3,"credit":0,"note":""},{"compte":"1000","debit":0,"credit":3219.3,"note":""}],"total":3219.3,"source":"depense","ref":"exp_96"},{"date":"2026-03-05","libelle":"Dépense — web","lignes":[{"compte":"CH-web","debit":39,"credit":0,"note":""},{"compte":"1300","debit":5.84,"credit":0,"note":""},{"compte":"1000","debit":0,"credit":44.84,"note":""}],"total":44.84,"source":"depense","ref":"exp_67"},{"date":"2026-03-06","libelle":"Vente SZ-1081","lignes":[{"compte":"1000","debit":117.22,"credit":0,"note":""},{"compte":"4000","debit":0,"credit":89,"note":""},{"compte":"4100","debit":0,"credit":12.95,"note":""},{"compte":"2300","debit":0,"credit":5.1,"note":""},{"compte":"2310","debit":0,"credit":10.17,"note":""}],"total":117.22,"source":"vente","ref":"ord_2026_1081"},{"date":"2026-03-06","libelle":"Coût des marchandises — SZ-1081","lignes":[{"compte":"5000","debit":31,"credit":0,"note":""},{"compte":"1200","debit":0,"credit":31,"note":""}],"total":31,"source":"cmv","ref":"ord_2026_1081"},{"date":"2026-03-09","libelle":"Vente SZ-1082","lignes":[{"compte":"1000","debit":421.96,"credit":0,"note":""},{"compte":"4000","debit":0,"credit":367,"note":""},{"compte":"2300","debit":0,"credit":18.35,"note":""},{"compte":"2310","debit":0,"credit":36.61,"note":""}],"total":421.96,"source":"vente","ref":"ord_2026_1082"},{"date":"2026-03-09","libelle":"Coût des marchandises — SZ-1082","lignes":[{"compte":"5000","debit":112,"credit":0,"note":""},{"compte":"1200","debit":0,"credit":112,"note":""}],"total":112,"source":"cmv","ref":"ord_2026_1082"},{"date":"2026-03-11","libelle":"Vente SZ-1084","lignes":[{"compte":"1000","debit":408.51,"credit":0,"note":""},{"compte":"4000","debit":0,"credit":418,"note":""},{"compte":"4010","debit":62.7,"credit":0,"note":""},{"compte":"2300","debit":0,"credit":17.77,"note":""},{"compte":"2310","debit":0,"credit":35.44,"note":""}],"total":471.21,"source":"vente","ref":"ord_2026_1084"},{"date":"2026-03-11","libelle":"Coût des marchandises — SZ-1084","lignes":[{"compte":"5000","debit":160,"credit":0,"note":""},{"compte":"1200","debit":0,"credit":160,"note":""}],"total":160,"source":"cmv","ref":"ord_2026_1084"},{"date":"2026-03-12","libelle":"Dépense — telecom","lignes":[{"compte":"CH-telecom","debit":62.1,"credit":0,"note":""},{"compte":"1300","debit":9.3,"credit":0,"note":""},{"compte":"1000","debit":0,"credit":71.4,"note":""}],"total":71.4,"source":"depense","ref":"exp_68"},{"date":"2026-03-14","libelle":"Vente SZ-1080","lignes":[{"compte":"1000","debit":105.72,"credit":0,"note":""},{"compte":"4000","debit":0,"credit":79,"note":""},{"compte":"4100","debit":0,"credit":12.95,"note":""},{"compte":"2300","debit":0,"credit":4.6,"note":""},{"compte":"2310","debit":0,"credit":9.17,"note":""}],"total":105.72,"source":"vente","ref":"ord_2026_1080"},{"date":"2026-03-14","libelle":"Coût des marchandises — SZ-1080","lignes":[{"compte":"5000","debit":27,"credit":0,"note":""},{"compte":"1200","debit":0,"credit":27,"note":""}],"total":27,"source":"cmv","ref":"ord_2026_1080"},{"date":"2026-03-14","libelle":"Vente SZ-1086","lignes":[{"compte":"1000","debit":205.81,"credit":0,"note":""},{"compte":"4000","debit":0,"credit":179,"note":""},{"compte":"2300","debit":0,"credit":8.95,"note":""},{"compte":"2310","debit":0,"credit":17.86,"note":""}],"total":205.81,"source":"vente","ref":"ord_2026_1086"},{"date":"2026-03-14","libelle":"Coût des marchandises — SZ-1086","lignes":[{"compte":"5000","debit":71,"credit":0,"note":""},{"compte":"1200","debit":0,"credit":71,"note":""}],"total":71,"source":"cmv","ref":"ord_2026_1086"},{"date":"2026-03-24","libelle":"Vente SZ-1085","lignes":[{"compte":"1000","debit":295.49,"credit":0,"note":""},{"compte":"4000","debit":0,"credit":257,"note":""},{"compte":"2300","debit":0,"credit":12.85,"note":""},{"compte":"2310","debit":0,"credit":25.64,"note":""}],"total":295.49,"source":"vente","ref":"ord_2026_1085"},{"date":"2026-03-24","libelle":"Coût des marchandises — SZ-1085","lignes":[{"compte":"5000","debit":79,"credit":0,"note":""},{"compte":"1200","debit":0,"credit":79,"note":""}],"total":79,"source":"cmv","ref":"ord_2026_1085"},{"date":"2026-04-01","libelle":"Dépense — loyer","lignes":[{"compte":"CH-loyer","debit":600,"credit":0,"note":""},{"compte":"1300","debit":89.85,"credit":0,"note":""},{"compte":"1000","debit":0,"credit":689.85,"note":""}],"total":689.85,"source":"depense","ref":"exp_69"},{"date":"2026-04-05","libelle":"Dépense — web","lignes":[{"compte":"CH-web","debit":39,"credit":0,"note":""},{"compte":"1300","debit":5.84,"credit":0,"note":""},{"compte":"1000","debit":0,"credit":44.84,"note":""}],"total":44.84,"source":"depense","ref":"exp_70"},{"date":"2026-04-06","libelle":"Vente SZ-1091","lignes":[{"compte":"1000","debit":352.97,"credit":0,"note":""},{"compte":"4000","debit":0,"credit":307,"note":""},{"compte":"2300","debit":0,"credit":15.35,"note":""},{"compte":"2310","debit":0,"credit":30.62,"note":""}],"total":352.97,"source":"vente","ref":"ord_2026_1091"},{"date":"2026-04-06","libelle":"Coût des marchandises — SZ-1091","lignes":[{"compte":"5000","debit":111,"credit":0,"note":""},{"compte":"1200","debit":0,"credit":111,"note":""}],"total":111,"source":"cmv","ref":"ord_2026_1091"},{"date":"2026-04-07","libelle":"Vente SZ-1087","lignes":[{"compte":"1000","debit":502.44,"credit":0,"note":""},{"compte":"4000","debit":0,"credit":437,"note":""},{"compte":"2300","debit":0,"credit":21.85,"note":""},{"compte":"2310","debit":0,"credit":43.59,"note":""}],"total":502.44,"source":"vente","ref":"ord_2026_1087"},{"date":"2026-04-07","libelle":"Coût des marchandises — SZ-1087","lignes":[{"compte":"5000","debit":167,"credit":0,"note":""},{"compte":"1200","debit":0,"credit":167,"note":""}],"total":167,"source":"cmv","ref":"ord_2026_1087"},{"date":"2026-04-08","libelle":"Dépense — livraison","lignes":[{"compte":"CH-livraison","debit":186.75,"credit":0,"note":""},{"compte":"1300","debit":27.97,"credit":0,"note":""},{"compte":"1000","debit":0,"credit":214.72,"note":""}],"total":214.72,"source":"depense","ref":"exp_73"},{"date":"2026-04-10","libelle":"Dépense — honoraires","lignes":[{"compte":"CH-honoraires","debit":950,"credit":0,"note":""},{"compte":"1300","debit":142.26,"credit":0,"note":""},{"compte":"1000","debit":0,"credit":1092.26,"note":""}],"total":1092.26,"source":"depense","ref":"exp_95"},{"date":"2026-04-12","libelle":"Dépense — telecom","lignes":[{"compte":"CH-telecom","debit":62.1,"credit":0,"note":""},{"compte":"1300","debit":9.3,"credit":0,"note":""},{"compte":"1000","debit":0,"credit":71.4,"note":""}],"total":71.4,"source":"depense","ref":"exp_71"},{"date":"2026-04-15","libelle":"Dépense — pub","lignes":[{"compte":"CH-pub","debit":260,"credit":0,"note":""},{"compte":"1300","debit":38.94,"credit":0,"note":""},{"compte":"1000","debit":0,"credit":298.94,"note":""}],"total":298.94,"source":"depense","ref":"exp_72"},{"date":"2026-04-21","libelle":"Vente SZ-1093","lignes":[{"compte":"1000","debit":140.96,"credit":0,"note":""},{"compte":"4000","debit":0,"credit":129,"note":""},{"compte":"4010","debit":19.35,"credit":0,"note":""},{"compte":"4100","debit":0,"credit":12.95,"note":""},{"compte":"2300","debit":0,"credit":6.13,"note":""},{"compte":"2310","debit":0,"credit":12.23,"note":""}],"total":160.31,"source":"vente","ref":"ord_2026_1093"},{"date":"2026-04-21","libelle":"Coût des marchandises — SZ-1093","lignes":[{"compte":"5000","debit":48,"credit":0,"note":""},{"compte":"1200","debit":0,"credit":48,"note":""}],"total":48,"source":"cmv","ref":"ord_2026_1093"},{"date":"2026-04-23","libelle":"Vente SZ-1089","lignes":[{"compte":"1000","debit":163.21,"credit":0,"note":""},{"compte":"4000","debit":0,"credit":129,"note":""},{"compte":"4100","debit":0,"credit":12.95,"note":""},{"compte":"2300","debit":0,"credit":7.1,"note":""},{"compte":"2310","debit":0,"credit":14.16,"note":""}],"total":163.21,"source":"vente","ref":"ord_2026_1089"},{"date":"2026-04-23","libelle":"Coût des marchandises — SZ-1089","lignes":[{"compte":"5000","debit":48,"credit":0,"note":""},{"compte":"1200","debit":0,"credit":48,"note":""}],"total":48,"source":"cmv","ref":"ord_2026_1089"},{"date":"2026-04-25","libelle":"Vente SZ-1090","lignes":[{"compte":"1000","debit":149.75,"credit":0,"note":""},{"compte":"4000","debit":0,"credit":138,"note":""},{"compte":"4010","debit":20.7,"credit":0,"note":""},{"compte":"4100","debit":0,"credit":12.95,"note":""},{"compte":"2300","debit":0,"credit":6.51,"note":""},{"compte":"2310","debit":0,"credit":12.99,"note":""}],"total":170.45,"source":"vente","ref":"ord_2026_1090"},{"date":"2026-04-25","libelle":"Coût des marchandises — SZ-1090","lignes":[{"compte":"5000","debit":36,"credit":0,"note":""},{"compte":"1200","debit":0,"credit":36,"note":""}],"total":36,"source":"cmv","ref":"ord_2026_1090"},{"date":"2026-04-27","libelle":"Vente SZ-1094","lignes":[{"compte":"1000","debit":117.22,"credit":0,"note":""},{"compte":"4000","debit":0,"credit":89,"note":""},{"compte":"4100","debit":0,"credit":12.95,"note":""},{"compte":"2300","debit":0,"credit":5.1,"note":""},{"compte":"2310","debit":0,"credit":10.17,"note":""}],"total":117.22,"source":"vente","ref":"ord_2026_1094"},{"date":"2026-04-27","libelle":"Coût des marchandises — SZ-1094","lignes":[{"compte":"5000","debit":31,"credit":0,"note":""},{"compte":"1200","debit":0,"credit":31,"note":""}],"total":31,"source":"cmv","ref":"ord_2026_1094"},{"date":"2026-05-01","libelle":"Dépense — loyer","lignes":[{"compte":"CH-loyer","debit":600,"credit":0,"note":""},{"compte":"1300","debit":89.85,"credit":0,"note":""},{"compte":"1000","debit":0,"credit":689.85,"note":""}],"total":689.85,"source":"depense","ref":"exp_74"},{"date":"2026-05-05","libelle":"Dépense — web","lignes":[{"compte":"CH-web","debit":39,"credit":0,"note":""},{"compte":"1300","debit":5.84,"credit":0,"note":""},{"compte":"1000","debit":0,"credit":44.84,"note":""}],"total":44.84,"source":"depense","ref":"exp_75"},{"date":"2026-05-06","libelle":"Vente SZ-1098","lignes":[{"compte":"1000","debit":377.12,"credit":0,"note":""},{"compte":"4000","debit":0,"credit":328,"note":""},{"compte":"2300","debit":0,"credit":16.4,"note":""},{"compte":"2310","debit":0,"credit":32.72,"note":""}],"total":377.12,"source":"vente","ref":"ord_2026_1098"},{"date":"2026-05-06","libelle":"Coût des marchandises — SZ-1098","lignes":[{"compte":"5000","debit":112,"credit":0,"note":""},{"compte":"1200","debit":0,"credit":112,"note":""}],"total":112,"source":"cmv","ref":"ord_2026_1098"},{"date":"2026-05-07","libelle":"Vente SZ-1102","lignes":[{"compte":"1000","debit":640.41,"credit":0,"note":""},{"compte":"4000","debit":0,"credit":557,"note":""},{"compte":"2300","debit":0,"credit":27.85,"note":""},{"compte":"2310","debit":0,"credit":55.56,"note":""}],"total":640.41,"source":"vente","ref":"ord_2026_1102"},{"date":"2026-05-07","libelle":"Coût des marchandises — SZ-1102","lignes":[{"compte":"5000","debit":214,"credit":0,"note":""},{"compte":"1200","debit":0,"credit":214,"note":""}],"total":214,"source":"cmv","ref":"ord_2026_1102"},{"date":"2026-05-09","libelle":"Dépense — bureau","lignes":[{"compte":"CH-bureau","debit":73.2,"credit":0,"note":""},{"compte":"1300","debit":10.96,"credit":0,"note":""},{"compte":"1000","debit":0,"credit":84.16,"note":""}],"total":84.16,"source":"depense","ref":"exp_99"},{"date":"2026-05-10","libelle":"Vente SZ-1096","lignes":[{"compte":"1000","debit":117.22,"credit":0,"note":""},{"compte":"4000","debit":0,"credit":89,"note":""},{"compte":"4100","debit":0,"credit":12.95,"note":""},{"compte":"2300","debit":0,"credit":5.1,"note":""},{"compte":"2310","debit":0,"credit":10.17,"note":""}],"total":117.22,"source":"vente","ref":"ord_2026_1096"},{"date":"2026-05-10","libelle":"Coût des marchandises — SZ-1096","lignes":[{"compte":"5000","debit":31,"credit":0,"note":""},{"compte":"1200","debit":0,"credit":31,"note":""}],"total":31,"source":"cmv","ref":"ord_2026_1096"},{"date":"2026-05-11","libelle":"Vente SZ-1095","lignes":[{"compte":"1000","debit":117.22,"credit":0,"note":""},{"compte":"4000","debit":0,"credit":89,"note":""},{"compte":"4100","debit":0,"credit":12.95,"note":""},{"compte":"2300","debit":0,"credit":5.1,"note":""},{"compte":"2310","debit":0,"credit":10.17,"note":""}],"total":117.22,"source":"vente","ref":"ord_2026_1095"},{"date":"2026-05-11","libelle":"Coût des marchandises — SZ-1095","lignes":[{"compte":"5000","debit":31,"credit":0,"note":""},{"compte":"1200","debit":0,"credit":31,"note":""}],"total":31,"source":"cmv","ref":"ord_2026_1095"},{"date":"2026-05-12","libelle":"Dépense — telecom","lignes":[{"compte":"CH-telecom","debit":62.1,"credit":0,"note":""},{"compte":"1300","debit":9.3,"credit":0,"note":""},{"compte":"1000","debit":0,"credit":71.4,"note":""}],"total":71.4,"source":"depense","ref":"exp_76"},{"date":"2026-05-16","libelle":"Vente SZ-1097","lignes":[{"compte":"1000","debit":332.28,"credit":0,"note":""},{"compte":"4000","debit":0,"credit":289,"note":""},{"compte":"2300","debit":0,"credit":14.45,"note":""},{"compte":"2310","debit":0,"credit":28.83,"note":""}],"total":332.28,"source":"vente","ref":"ord_2026_1097"},{"date":"2026-05-16","libelle":"Coût des marchandises — SZ-1097","lignes":[{"compte":"5000","debit":112,"credit":0,"note":""},{"compte":"1200","debit":0,"credit":112,"note":""}],"total":112,"source":"cmv","ref":"ord_2026_1097"},{"date":"2026-05-16","libelle":"Vente SZ-1100","lignes":[{"compte":"1000","debit":128.72,"credit":0,"note":""},{"compte":"4000","debit":0,"credit":99,"note":""},{"compte":"4100","debit":0,"credit":12.95,"note":""},{"compte":"2300","debit":0,"credit":5.6,"note":""},{"compte":"2310","debit":0,"credit":11.17,"note":""}],"total":128.72,"source":"vente","ref":"ord_2026_1100"},{"date":"2026-05-16","libelle":"Coût des marchandises — SZ-1100","lignes":[{"compte":"5000","debit":36,"credit":0,"note":""},{"compte":"1200","debit":0,"credit":36,"note":""}],"total":36,"source":"cmv","ref":"ord_2026_1100"},{"date":"2026-05-20","libelle":"Dépense — emballage","lignes":[{"compte":"CH-emballage","debit":142.3,"credit":0,"note":""},{"compte":"1300","debit":21.31,"credit":0,"note":""},{"compte":"1000","debit":0,"credit":163.61,"note":""}],"total":163.61,"source":"depense","ref":"exp_77"},{"date":"2026-05-21","libelle":"Remboursement SZ-1080","lignes":[{"compte":"4020","debit":79,"credit":0,"note":""},{"compte":"2300","debit":3.95,"credit":0,"note":""},{"compte":"2310","debit":7.88,"credit":0,"note":""},{"compte":"1000","debit":0,"credit":90.83,"note":""}],"total":90.83,"source":"remboursement","ref":"rf_SZ-1080"},{"date":"2026-05-21","libelle":"Retour au stock — SZ-1080","lignes":[{"compte":"1200","debit":27,"credit":0,"note":""},{"compte":"5000","debit":0,"credit":27,"note":""}],"total":27,"source":"cmv-retour","ref":"rf_SZ-1080"},{"date":"2026-05-22","libelle":"Vente SZ-1101","lignes":[{"compte":"1000","debit":640.41,"credit":0,"note":""},{"compte":"4000","debit":0,"credit":557,"note":""},{"compte":"2300","debit":0,"credit":27.85,"note":""},{"compte":"2310","debit":0,"credit":55.56,"note":""}],"total":640.41,"source":"vente","ref":"ord_2026_1101"},{"date":"2026-05-22","libelle":"Coût des marchandises — SZ-1101","lignes":[{"compte":"5000","debit":214,"credit":0,"note":""},{"compte":"1200","debit":0,"credit":214,"note":""}],"total":214,"source":"cmv","ref":"ord_2026_1101"},{"date":"2026-05-26","libelle":"Vente SZ-1099","lignes":[{"compte":"1000","debit":300.03,"credit":0,"note":""},{"compte":"4000","debit":0,"credit":307,"note":""},{"compte":"4010","debit":46.05,"credit":0,"note":""},{"compte":"2300","debit":0,"credit":13.05,"note":""},{"compte":"2310","debit":0,"credit":26.03,"note":""}],"total":346.08,"source":"vente","ref":"ord_2026_1099"},{"date":"2026-05-26","libelle":"Coût des marchandises — SZ-1099","lignes":[{"compte":"5000","debit":111,"credit":0,"note":""},{"compte":"1200","debit":0,"credit":111,"note":""}],"total":111,"source":"cmv","ref":"ord_2026_1099"},{"date":"2026-05-26","libelle":"Vente SZ-1103","lignes":[{"compte":"1000","debit":250.65,"credit":0,"note":""},{"compte":"4000","debit":0,"credit":218,"note":""},{"compte":"2300","debit":0,"credit":10.9,"note":""},{"compte":"2310","debit":0,"credit":21.75,"note":""}],"total":250.65,"source":"vente","ref":"ord_2026_1103"},{"date":"2026-05-26","libelle":"Coût des marchandises — SZ-1103","lignes":[{"compte":"5000","debit":79,"credit":0,"note":""},{"compte":"1200","debit":0,"credit":79,"note":""}],"total":79,"source":"cmv","ref":"ord_2026_1103"},{"date":"2026-06-01","libelle":"Dépense — loyer","lignes":[{"compte":"CH-loyer","debit":600,"credit":0,"note":""},{"compte":"1300","debit":89.85,"credit":0,"note":""},{"compte":"1000","debit":0,"credit":689.85,"note":""}],"total":689.85,"source":"depense","ref":"exp_78"},{"date":"2026-06-04","libelle":"Vente SZ-1109","lignes":[{"compte":"1000","debit":251.16,"credit":0,"note":""},{"compte":"4000","debit":0,"credit":257,"note":""},{"compte":"4010","debit":38.55,"credit":0,"note":""},{"compte":"2300","debit":0,"credit":10.92,"note":""},{"compte":"2310","debit":0,"credit":21.79,"note":""}],"total":289.71,"source":"vente","ref":"ord_2026_1109"},{"date":"2026-06-04","libelle":"Coût des marchandises — SZ-1109","lignes":[{"compte":"5000","debit":90,"credit":0,"note":""},{"compte":"1200","debit":0,"credit":90,"note":""}],"total":90,"source":"cmv","ref":"ord_2026_1109"},{"date":"2026-06-05","libelle":"Dépense — web","lignes":[{"compte":"CH-web","debit":39,"credit":0,"note":""},{"compte":"1300","debit":5.84,"credit":0,"note":""},{"compte":"1000","debit":0,"credit":44.84,"note":""}],"total":44.84,"source":"depense","ref":"exp_79"},{"date":"2026-06-11","libelle":"Vente SZ-1106","lignes":[{"compte":"1000","debit":421.96,"credit":0,"note":""},{"compte":"4000","debit":0,"credit":367,"note":""},{"compte":"2300","debit":0,"credit":18.35,"note":""},{"compte":"2310","debit":0,"credit":36.61,"note":""}],"total":421.96,"source":"vente","ref":"ord_2026_1106"},{"date":"2026-06-11","libelle":"Coût des marchandises — SZ-1106","lignes":[{"compte":"5000","debit":138,"credit":0,"note":""},{"compte":"1200","debit":0,"credit":138,"note":""}],"total":138,"source":"cmv","ref":"ord_2026_1106"},{"date":"2026-06-12","libelle":"Dépense — telecom","lignes":[{"compte":"CH-telecom","debit":62.1,"credit":0,"note":""},{"compte":"1300","debit":9.3,"credit":0,"note":""},{"compte":"1000","debit":0,"credit":71.4,"note":""}],"total":71.4,"source":"depense","ref":"exp_80"},{"date":"2026-06-15","libelle":"Dépense — pub","lignes":[{"compte":"CH-pub","debit":260,"credit":0,"note":""},{"compte":"1300","debit":38.94,"credit":0,"note":""},{"compte":"1000","debit":0,"credit":298.94,"note":""}],"total":298.94,"source":"depense","ref":"exp_81"},{"date":"2026-06-17","libelle":"Vente SZ-1107","lignes":[{"compte":"1000","debit":308.13,"credit":0,"note":""},{"compte":"4000","debit":0,"credit":268,"note":""},{"compte":"2300","debit":0,"credit":13.4,"note":""},{"compte":"2310","debit":0,"credit":26.73,"note":""}],"total":308.13,"source":"vente","ref":"ord_2026_1107"},{"date":"2026-06-17","libelle":"Coût des marchandises — SZ-1107","lignes":[{"compte":"5000","debit":102,"credit":0,"note":""},{"compte":"1200","debit":0,"credit":102,"note":""}],"total":102,"source":"cmv","ref":"ord_2026_1107"},{"date":"2026-06-17","libelle":"Vente SZ-1108","lignes":[{"compte":"1000","debit":358.67,"credit":0,"note":""},{"compte":"4000","debit":0,"credit":367,"note":""},{"compte":"4010","debit":55.05,"credit":0,"note":""},{"compte":"2300","debit":0,"credit":15.6,"note":""},{"compte":"2310","debit":0,"credit":31.12,"note":""}],"total":413.72,"source":"vente","ref":"ord_2026_1108"},{"date":"2026-06-17","libelle":"Coût des marchandises — SZ-1108","lignes":[{"compte":"5000","debit":138,"credit":0,"note":""},{"compte":"1200","debit":0,"credit":138,"note":""}],"total":138,"source":"cmv","ref":"ord_2026_1108"},{"date":"2026-06-17","libelle":"Dépense — repas","lignes":[{"compte":"CH-repas","debit":86.5,"credit":0,"note":""},{"compte":"1300","debit":12.96,"credit":0,"note":""},{"compte":"1000","debit":0,"credit":99.46,"note":""}],"total":99.46,"source":"depense","ref":"exp_98"},{"date":"2026-06-22","libelle":"Vente SZ-1110","lignes":[{"compte":"1000","debit":117.22,"credit":0,"note":""},{"compte":"4000","debit":0,"credit":89,"note":""},{"compte":"4100","debit":0,"credit":12.95,"note":""},{"compte":"2300","debit":0,"credit":5.1,"note":""},{"compte":"2310","debit":0,"credit":10.17,"note":""}],"total":117.22,"source":"vente","ref":"ord_2026_1110"},{"date":"2026-06-22","libelle":"Coût des marchandises — SZ-1110","lignes":[{"compte":"5000","debit":31,"credit":0,"note":""},{"compte":"1200","debit":0,"credit":31,"note":""}],"total":31,"source":"cmv","ref":"ord_2026_1110"},{"date":"2026-06-24","libelle":"Vente SZ-1104","lignes":[{"compte":"1000","debit":260.94,"credit":0,"note":""},{"compte":"4000","debit":0,"credit":267,"note":""},{"compte":"4010","debit":40.05,"credit":0,"note":""},{"compte":"2300","debit":0,"credit":11.35,"note":""},{"compte":"2310","debit":0,"credit":22.64,"note":""}],"total":300.99,"source":"vente","ref":"ord_2026_1104"},{"date":"2026-06-24","libelle":"Coût des marchandises — SZ-1104","lignes":[{"compte":"5000","debit":84,"credit":0,"note":""},{"compte":"1200","debit":0,"credit":84,"note":""}],"total":84,"source":"cmv","ref":"ord_2026_1104"},{"date":"2026-06-25","libelle":"Vente SZ-1105","lignes":[{"compte":"1000","debit":261.91,"credit":0,"note":""},{"compte":"4000","debit":0,"credit":268,"note":""},{"compte":"4010","debit":40.2,"credit":0,"note":""},{"compte":"2300","debit":0,"credit":11.39,"note":""},{"compte":"2310","debit":0,"credit":22.72,"note":""}],"total":302.11,"source":"vente","ref":"ord_2026_1105"},{"date":"2026-06-25","libelle":"Coût des marchandises — SZ-1105","lignes":[{"compte":"5000","debit":102,"credit":0,"note":""},{"compte":"1200","debit":0,"credit":102,"note":""}],"total":102,"source":"cmv","ref":"ord_2026_1105"},{"date":"2026-06-30","libelle":"Retrait du propriétaire — juin","lignes":[{"compte":"3200","debit":1200,"credit":0,"note":""},{"compte":"1000","debit":0,"credit":1200,"note":""}],"total":1200,"source":"manuelle","ref":"ec_mh3c4d"},{"date":"2026-07-01","libelle":"Dépense — loyer","lignes":[{"compte":"CH-loyer","debit":600,"credit":0,"note":""},{"compte":"1300","debit":89.85,"credit":0,"note":""},{"compte":"1000","debit":0,"credit":689.85,"note":""}],"total":689.85,"source":"depense","ref":"exp_82"},{"date":"2026-07-03","libelle":"Vente SZ-1111","lignes":[{"compte":"1000","debit":117.22,"credit":0,"note":""},{"compte":"4000","debit":0,"credit":89,"note":""},{"compte":"4100","debit":0,"credit":12.95,"note":""},{"compte":"2300","debit":0,"credit":5.1,"note":""},{"compte":"2310","debit":0,"credit":10.17,"note":""}],"total":117.22,"source":"vente","ref":"ord_2026_1111"},{"date":"2026-07-03","libelle":"Coût des marchandises — SZ-1111","lignes":[{"compte":"5000","debit":31,"credit":0,"note":""},{"compte":"1200","debit":0,"credit":31,"note":""}],"total":31,"source":"cmv","ref":"ord_2026_1111"},{"date":"2026-07-05","libelle":"Dépense — web","lignes":[{"compte":"CH-web","debit":39,"credit":0,"note":""},{"compte":"1300","debit":5.84,"credit":0,"note":""},{"compte":"1000","debit":0,"credit":44.84,"note":""}],"total":44.84,"source":"depense","ref":"exp_83"},{"date":"2026-07-06","libelle":"Vente SZ-1113","lignes":[{"compte":"1000","debit":128.72,"credit":0,"note":""},{"compte":"4000","debit":0,"credit":99,"note":""},{"compte":"4100","debit":0,"credit":12.95,"note":""},{"compte":"2300","debit":0,"credit":5.6,"note":""},{"compte":"2310","debit":0,"credit":11.17,"note":""}],"total":128.72,"source":"vente","ref":"ord_2026_1113"},{"date":"2026-07-06","libelle":"Coût des marchandises — SZ-1113","lignes":[{"compte":"5000","debit":36,"credit":0,"note":""},{"compte":"1200","debit":0,"credit":36,"note":""}],"total":36,"source":"cmv","ref":"ord_2026_1113"},{"date":"2026-07-06","libelle":"Vente SZ-1117","lignes":[{"compte":"1000","debit":778.38,"credit":0,"note":""},{"compte":"4000","debit":0,"credit":677,"note":""},{"compte":"2300","debit":0,"credit":33.85,"note":""},{"compte":"2310","debit":0,"credit":67.53,"note":""}],"total":778.38,"source":"vente","ref":"ord_2026_1117"},{"date":"2026-07-06","libelle":"Coût des marchandises — SZ-1117","lignes":[{"compte":"5000","debit":260,"credit":0,"note":""},{"compte":"1200","debit":0,"credit":260,"note":""}],"total":260,"source":"cmv","ref":"ord_2026_1117"},{"date":"2026-07-08","libelle":"Vente SZ-1116","lignes":[{"compte":"1000","debit":128.72,"credit":0,"note":""},{"compte":"4000","debit":0,"credit":99,"note":""},{"compte":"4100","debit":0,"credit":12.95,"note":""},{"compte":"2300","debit":0,"credit":5.6,"note":""},{"compte":"2310","debit":0,"credit":11.17,"note":""}],"total":128.72,"source":"vente","ref":"ord_2026_1116"},{"date":"2026-07-08","libelle":"Coût des marchandises — SZ-1116","lignes":[{"compte":"5000","debit":36,"credit":0,"note":""},{"compte":"1200","debit":0,"credit":36,"note":""}],"total":36,"source":"cmv","ref":"ord_2026_1116"},{"date":"2026-07-08","libelle":"Dépense — livraison","lignes":[{"compte":"CH-livraison","debit":186.75,"credit":0,"note":""},{"compte":"1300","debit":27.97,"credit":0,"note":""},{"compte":"1000","debit":0,"credit":214.72,"note":""}],"total":214.72,"source":"depense","ref":"exp_85"},{"date":"2026-07-12","libelle":"Dépense — telecom","lignes":[{"compte":"CH-telecom","debit":62.1,"credit":0,"note":""},{"compte":"1300","debit":9.3,"credit":0,"note":""},{"compte":"1000","debit":0,"credit":71.4,"note":""}],"total":71.4,"source":"depense","ref":"exp_84"},{"date":"2026-07-23","libelle":"Vente SZ-1115","lignes":[{"compte":"1000","debit":480.6,"credit":0,"note":""},{"compte":"4000","debit":0,"credit":418,"note":""},{"compte":"2300","debit":0,"credit":20.9,"note":""},{"compte":"2310","debit":0,"credit":41.7,"note":""}],"total":480.6,"source":"vente","ref":"ord_2026_1115"},{"date":"2026-07-23","libelle":"Coût des marchandises — SZ-1115","lignes":[{"compte":"5000","debit":160,"credit":0,"note":""},{"compte":"1200","debit":0,"credit":160,"note":""}],"total":160,"source":"cmv","ref":"ord_2026_1115"},{"date":"2026-07-24","libelle":"Vente SZ-1114","lignes":[{"compte":"1000","debit":169.3,"credit":0,"note":""},{"compte":"4000","debit":0,"credit":158,"note":""},{"compte":"4010","debit":23.7,"credit":0,"note":""},{"compte":"4100","debit":0,"credit":12.95,"note":""},{"compte":"2300","debit":0,"credit":7.36,"note":""},{"compte":"2310","debit":0,"credit":14.69,"note":""}],"total":193,"source":"vente","ref":"ord_2026_1114"},{"date":"2026-07-24","libelle":"Coût des marchandises — SZ-1114","lignes":[{"compte":"5000","debit":54,"credit":0,"note":""},{"compte":"1200","debit":0,"credit":54,"note":""}],"total":54,"source":"cmv","ref":"ord_2026_1114"},{"date":"2026-07-30","libelle":"Remboursement SZ-1111","lignes":[{"compte":"4020","debit":89,"credit":0,"note":""},{"compte":"2300","debit":4.45,"credit":0,"note":""},{"compte":"2310","debit":8.88,"credit":0,"note":""},{"compte":"1000","debit":0,"credit":102.33,"note":""}],"total":102.33,"source":"remboursement","ref":"rf_SZ-1111"},{"date":"2026-07-30","libelle":"Retour au stock — SZ-1111","lignes":[{"compte":"1200","debit":31,"credit":0,"note":""},{"compte":"5000","debit":0,"credit":31,"note":""}],"total":31,"source":"cmv-retour","ref":"rf_SZ-1111"},{"date":"2026-08-01","libelle":"Dépense — loyer","lignes":[{"compte":"CH-loyer","debit":600,"credit":0,"note":""},{"compte":"1300","debit":89.85,"credit":0,"note":""},{"compte":"1000","debit":0,"credit":689.85,"note":""}],"total":689.85,"source":"depense","ref":"exp_86"},{"date":"2026-08-05","libelle":"Dépense — web","lignes":[{"compte":"CH-web","debit":39,"credit":0,"note":""},{"compte":"1300","debit":5.84,"credit":0,"note":""},{"compte":"1000","debit":0,"credit":44.84,"note":""}],"total":44.84,"source":"depense","ref":"exp_87"},{"date":"2026-08-06","libelle":"Vente SZ-1124","lignes":[{"compte":"1000","debit":128.72,"credit":0,"note":""},{"compte":"4000","debit":0,"credit":99,"note":""},{"compte":"4100","debit":0,"credit":12.95,"note":""},{"compte":"2300","debit":0,"credit":5.6,"note":""},{"compte":"2310","debit":0,"credit":11.17,"note":""}],"total":128.72,"source":"vente","ref":"ord_2026_1124"},{"date":"2026-08-06","libelle":"Coût des marchandises — SZ-1124","lignes":[{"compte":"5000","debit":36,"credit":0,"note":""},{"compte":"1200","debit":0,"credit":36,"note":""}],"total":36,"source":"cmv","ref":"ord_2026_1124"},{"date":"2026-08-08","libelle":"Vente SZ-1125","lignes":[{"compte":"1000","debit":319.63,"credit":0,"note":""},{"compte":"4000","debit":0,"credit":278,"note":""},{"compte":"2300","debit":0,"credit":13.9,"note":""},{"compte":"2310","debit":0,"credit":27.73,"note":""}],"total":319.63,"source":"vente","ref":"ord_2026_1125"},{"date":"2026-08-08","libelle":"Coût des marchandises — SZ-1125","lignes":[{"compte":"5000","debit":107,"credit":0,"note":""},{"compte":"1200","debit":0,"credit":107,"note":""}],"total":107,"source":"cmv","ref":"ord_2026_1125"},{"date":"2026-08-09","libelle":"Vente SZ-1120","lignes":[{"compte":"1000","debit":205.81,"credit":0,"note":""},{"compte":"4000","debit":0,"credit":179,"note":""},{"compte":"2300","debit":0,"credit":8.95,"note":""},{"compte":"2310","debit":0,"credit":17.86,"note":""}],"total":205.81,"source":"vente","ref":"ord_2026_1120"},{"date":"2026-08-09","libelle":"Coût des marchandises — SZ-1120","lignes":[{"compte":"5000","debit":71,"credit":0,"note":""},{"compte":"1200","debit":0,"credit":71,"note":""}],"total":71,"source":"cmv","ref":"ord_2026_1120"},{"date":"2026-08-11","libelle":"Vente SZ-1121","lignes":[{"compte":"1000","debit":163.21,"credit":0,"note":""},{"compte":"4000","debit":0,"credit":129,"note":""},{"compte":"4100","debit":0,"credit":12.95,"note":""},{"compte":"2300","debit":0,"credit":7.1,"note":""},{"compte":"2310","debit":0,"credit":14.16,"note":""}],"total":163.21,"source":"vente","ref":"ord_2026_1121"},{"date":"2026-08-11","libelle":"Coût des marchandises — SZ-1121","lignes":[{"compte":"5000","debit":48,"credit":0,"note":""},{"compte":"1200","debit":0,"credit":48,"note":""}],"total":48,"source":"cmv","ref":"ord_2026_1121"},{"date":"2026-08-12","libelle":"Vente SZ-1119","lignes":[{"compte":"1000","debit":179.08,"credit":0,"note":""},{"compte":"4000","debit":0,"credit":168,"note":""},{"compte":"4010","debit":25.2,"credit":0,"note":""},{"compte":"4100","debit":0,"credit":12.95,"note":""},{"compte":"2300","debit":0,"credit":7.79,"note":""},{"compte":"2310","debit":0,"credit":15.54,"note":""}],"total":204.28,"source":"vente","ref":"ord_2026_1119"},{"date":"2026-08-12","libelle":"Coût des marchandises — SZ-1119","lignes":[{"compte":"5000","debit":58,"credit":0,"note":""},{"compte":"1200","debit":0,"credit":58,"note":""}],"total":58,"source":"cmv","ref":"ord_2026_1119"},{"date":"2026-08-12","libelle":"Dépense — telecom","lignes":[{"compte":"CH-telecom","debit":62.1,"credit":0,"note":""},{"compte":"1300","debit":9.3,"credit":0,"note":""},{"compte":"1000","debit":0,"credit":71.4,"note":""}],"total":71.4,"source":"depense","ref":"exp_88"},{"date":"2026-08-15","libelle":"Dépense — pub","lignes":[{"compte":"CH-pub","debit":260,"credit":0,"note":""},{"compte":"1300","debit":38.94,"credit":0,"note":""},{"compte":"1000","debit":0,"credit":298.94,"note":""}],"total":298.94,"source":"depense","ref":"exp_89"},{"date":"2026-08-17","libelle":"Vente SZ-1122","lignes":[{"compte":"1000","debit":434.61,"credit":0,"note":""},{"compte":"4000","debit":0,"credit":378,"note":""},{"compte":"2300","debit":0,"credit":18.9,"note":""},{"compte":"2310","debit":0,"credit":37.71,"note":""}],"total":434.61,"source":"vente","ref":"ord_2026_1122"},{"date":"2026-08-17","libelle":"Coût des marchandises — SZ-1122","lignes":[{"compte":"5000","debit":143,"credit":0,"note":""},{"compte":"1200","debit":0,"credit":143,"note":""}],"total":143,"source":"cmv","ref":"ord_2026_1122"},{"date":"2026-08-19","libelle":"Vente SZ-1123","lignes":[{"compte":"1000","debit":163.21,"credit":0,"note":""},{"compte":"4000","debit":0,"credit":129,"note":""},{"compte":"4100","debit":0,"credit":12.95,"note":""},{"compte":"2300","debit":0,"credit":7.1,"note":""},{"compte":"2310","debit":0,"credit":14.16,"note":""}],"total":163.21,"source":"vente","ref":"ord_2026_1123"},{"date":"2026-08-19","libelle":"Coût des marchandises — SZ-1123","lignes":[{"compte":"5000","debit":48,"credit":0,"note":""},{"compte":"1200","debit":0,"credit":48,"note":""}],"total":48,"source":"cmv","ref":"ord_2026_1123"},{"date":"2026-08-20","libelle":"Dépense — emballage","lignes":[{"compte":"CH-emballage","debit":142.3,"credit":0,"note":""},{"compte":"1300","debit":21.31,"credit":0,"note":""},{"compte":"1000","debit":0,"credit":163.61,"note":""}],"total":163.61,"source":"depense","ref":"exp_90"},{"date":"2026-08-22","libelle":"Achat de marchandise — stock","lignes":[{"compte":"1200","debit":2400,"credit":0,"note":""},{"compte":"1300","debit":359.4,"credit":0,"note":""},{"compte":"1000","debit":0,"credit":2759.4,"note":""}],"total":2759.4,"source":"depense","ref":"exp_97"},{"date":"2026-08-24","libelle":"Vente SZ-1118","lignes":[{"compte":"1000","debit":456.45,"credit":0,"note":""},{"compte":"4000","debit":0,"credit":397,"note":""},{"compte":"2300","debit":0,"credit":19.85,"note":""},{"compte":"2310","debit":0,"credit":39.6,"note":""}],"total":456.45,"source":"vente","ref":"ord_2026_1118"},{"date":"2026-08-24","libelle":"Coût des marchandises — SZ-1118","lignes":[{"compte":"5000","debit":142,"credit":0,"note":""},{"compte":"1200","debit":0,"credit":142,"note":""}],"total":142,"source":"cmv","ref":"ord_2026_1118"},{"date":"2026-08-31","libelle":"Frais bancaires non saisis — août (relevé Desjardins)","lignes":[{"compte":"CH-interets","debit":24.95,"credit":0,"note":""},{"compte":"1000","debit":0,"credit":24.95,"note":""}],"total":24.95,"source":"manuelle","ref":"ec_mh5e6f"},{"date":"2026-09-01","libelle":"Dépense — loyer","lignes":[{"compte":"CH-loyer","debit":600,"credit":0,"note":""},{"compte":"1300","debit":89.85,"credit":0,"note":""},{"compte":"1000","debit":0,"credit":689.85,"note":""}],"total":689.85,"source":"depense","ref":"exp_91"},{"date":"2026-09-05","libelle":"Dépense — web","lignes":[{"compte":"CH-web","debit":39,"credit":0,"note":""},{"compte":"1300","debit":5.84,"credit":0,"note":""},{"compte":"1000","debit":0,"credit":44.84,"note":""}],"total":44.84,"source":"depense","ref":"exp_92"},{"date":"2026-09-09","libelle":"Vente SZ-1128","lignes":[{"compte":"1000","debit":283.99,"credit":0,"note":""},{"compte":"4000","debit":0,"credit":247,"note":""},{"compte":"2300","debit":0,"credit":12.35,"note":""},{"compte":"2310","debit":0,"credit":24.64,"note":""}],"total":283.99,"source":"vente","ref":"ord_2026_1128"},{"date":"2026-09-09","libelle":"Coût des marchandises — SZ-1128","lignes":[{"compte":"5000","debit":75,"credit":0,"note":""},{"compte":"1200","debit":0,"credit":75,"note":""}],"total":75,"source":"cmv","ref":"ord_2026_1128"},{"date":"2026-09-10","libelle":"Dépense — interets","lignes":[{"compte":"CH-interets","debit":38.5,"credit":0,"note":""},{"compte":"1000","debit":0,"credit":38.5,"note":""}],"total":38.5,"source":"depense","ref":"exp_101"},{"date":"2026-09-12","libelle":"Vente SZ-1130","lignes":[{"compte":"1000","debit":480.6,"credit":0,"note":""},{"compte":"4000","debit":0,"credit":418,"note":""},{"compte":"2300","debit":0,"credit":20.9,"note":""},{"compte":"2310","debit":0,"credit":41.7,"note":""}],"total":480.6,"source":"vente","ref":"ord_2026_1130"},{"date":"2026-09-12","libelle":"Coût des marchandises — SZ-1130","lignes":[{"compte":"5000","debit":160,"credit":0,"note":""},{"compte":"1200","debit":0,"credit":160,"note":""}],"total":160,"source":"cmv","ref":"ord_2026_1130"},{"date":"2026-09-12","libelle":"Dépense — telecom","lignes":[{"compte":"CH-telecom","debit":62.1,"credit":0,"note":""},{"compte":"1300","debit":9.3,"credit":0,"note":""},{"compte":"1000","debit":0,"credit":71.4,"note":""}],"total":71.4,"source":"depense","ref":"exp_93"},{"date":"2026-09-15","libelle":"Vente SZ-1131","lignes":[{"compte":"1000","debit":467.95,"credit":0,"note":""},{"compte":"4000","debit":0,"credit":407,"note":""},{"compte":"2300","debit":0,"credit":20.35,"note":""},{"compte":"2310","debit":0,"credit":40.6,"note":""}],"total":467.95,"source":"vente","ref":"ord_2026_1131"},{"date":"2026-09-15","libelle":"Coût des marchandises — SZ-1131","lignes":[{"compte":"5000","debit":139,"credit":0,"note":""},{"compte":"1200","debit":0,"credit":139,"note":""}],"total":139,"source":"cmv","ref":"ord_2026_1131"},{"date":"2026-09-23","libelle":"Vente SZ-1129","lignes":[{"compte":"1000","debit":128.72,"credit":0,"note":""},{"compte":"4000","debit":0,"credit":99,"note":""},{"compte":"4100","debit":0,"credit":12.95,"note":""},{"compte":"2300","debit":0,"credit":5.6,"note":""},{"compte":"2310","debit":0,"credit":11.17,"note":""}],"total":128.72,"source":"vente","ref":"ord_2026_1129"},{"date":"2026-09-23","libelle":"Coût des marchandises — SZ-1129","lignes":[{"compte":"5000","debit":36,"credit":0,"note":""},{"compte":"1200","debit":0,"credit":36,"note":""}],"total":36,"source":"cmv","ref":"ord_2026_1129"},{"date":"2026-09-24","libelle":"Vente SZ-1126","lignes":[{"compte":"1000","debit":505.26,"credit":0,"note":""},{"compte":"4000","debit":0,"credit":517,"note":""},{"compte":"4010","debit":77.55,"credit":0,"note":""},{"compte":"2300","debit":0,"credit":21.97,"note":""},{"compte":"2310","debit":0,"credit":43.84,"note":""}],"total":582.81,"source":"vente","ref":"ord_2026_1126"},{"date":"2026-09-24","libelle":"Coût des marchandises — SZ-1126","lignes":[{"compte":"5000","debit":196,"credit":0,"note":""},{"compte":"1200","debit":0,"credit":196,"note":""}],"total":196,"source":"cmv","ref":"ord_2026_1126"},{"date":"2026-09-26","libelle":"Vente SZ-1127","lignes":[{"compte":"1000","debit":117.22,"credit":0,"note":""},{"compte":"4000","debit":0,"credit":89,"note":""},{"compte":"4100","debit":0,"credit":12.95,"note":""},{"compte":"2300","debit":0,"credit":5.1,"note":""},{"compte":"2310","debit":0,"credit":10.17,"note":""}],"total":117.22,"source":"vente","ref":"ord_2026_1127"},{"date":"2026-09-26","libelle":"Coût des marchandises — SZ-1127","lignes":[{"compte":"5000","debit":31,"credit":0,"note":""},{"compte":"1200","debit":0,"credit":31,"note":""}],"total":31,"source":"cmv","ref":"ord_2026_1127"}],"nbDerivees":170,"nbManuelles":3,"livre":[{"code":"1000","nom":"Encaisse","type":"actif","ligne":null,"sensAttendu":"debit","debit":22111.49,"credit":19670.58,"solde":2440.91,"mouvements":[{"date":"2026-01-01","libelle":"Dépense — loyer","debit":0,"credit":689.85,"source":"depense"},{"date":"2026-01-02","libelle":"Apport du propriétaire — fonds de roulement","debit":5000,"credit":0,"source":"manuelle"},{"date":"2026-01-05","libelle":"Dépense — web","debit":0,"credit":44.84,"source":"depense"},{"date":"2026-01-06","libelle":"Vente SZ-1071","debit":282.43,"credit":0,"source":"vente"},{"date":"2026-01-08","libelle":"Dépense — livraison","debit":0,"credit":214.72,"source":"depense"},{"date":"2026-01-10","libelle":"Vente SZ-1070","debit":205.81,"credit":0,"source":"vente"},{"date":"2026-01-11","libelle":"Vente SZ-1073","debit":251.16,"credit":0,"source":"vente"},{"date":"2026-01-12","libelle":"Dépense — telecom","debit":0,"credit":71.4,"source":"depense"},{"date":"2026-01-13","libelle":"Vente SZ-1072","debit":364.47,"credit":0,"source":"vente"},{"date":"2026-01-16","libelle":"Vente SZ-1069","debit":117.22,"credit":0,"source":"vente"},{"date":"2026-01-21","libelle":"Vente SZ-1074","debit":301,"credit":0,"source":"vente"},{"date":"2026-02-01","libelle":"Vente SZ-1076","debit":446.1,"credit":0,"source":"vente"},{"date":"2026-02-01","libelle":"Dépense — loyer","debit":0,"credit":689.85,"source":"depense"},{"date":"2026-02-05","libelle":"Dépense — web","debit":0,"credit":44.84,"source":"depense"},{"date":"2026-02-10","libelle":"Vente SZ-1078","debit":387.47,"credit":0,"source":"vente"},{"date":"2026-02-12","libelle":"Remboursement SZ-1072","debit":0,"credit":113.83,"source":"remboursement"},{"date":"2026-02-12","libelle":"Dépense — telecom","debit":0,"credit":71.4,"source":"depense"},{"date":"2026-02-14","libelle":"Dépense — assurance","debit":0,"credit":1260,"source":"depense"},{"date":"2026-02-15","libelle":"Dépense — pub","debit":0,"credit":298.94,"source":"depense"},{"date":"2026-02-20","libelle":"Vente SZ-1077","debit":250.65,"credit":0,"source":"vente"},{"date":"2026-02-20","libelle":"Dépense — emballage","debit":0,"credit":163.61,"source":"depense"},{"date":"2026-02-22","libelle":"Vente SZ-1075","debit":150.56,"credit":0,"source":"vente"},{"date":"2026-02-26","libelle":"Vente SZ-1079","debit":319.63,"credit":0,"source":"vente"},{"date":"2026-03-01","libelle":"Dépense — loyer","debit":0,"credit":689.85,"source":"depense"},{"date":"2026-03-03","libelle":"Vente SZ-1083","debit":332.28,"credit":0,"source":"vente"},{"date":"2026-03-03","libelle":"Achat de marchandise — stock","debit":0,"credit":3219.3,"source":"depense"},{"date":"2026-03-05","libelle":"Dépense — web","debit":0,"credit":44.84,"source":"depense"},{"date":"2026-03-06","libelle":"Vente SZ-1081","debit":117.22,"credit":0,"source":"vente"},{"date":"2026-03-09","libelle":"Vente SZ-1082","debit":421.96,"credit":0,"source":"vente"},{"date":"2026-03-11","libelle":"Vente SZ-1084","debit":408.51,"credit":0,"source":"vente"},{"date":"2026-03-12","libelle":"Dépense — telecom","debit":0,"credit":71.4,"source":"depense"},{"date":"2026-03-14","libelle":"Vente SZ-1080","debit":105.72,"credit":0,"source":"vente"},{"date":"2026-03-14","libelle":"Vente SZ-1086","debit":205.81,"credit":0,"source":"vente"},{"date":"2026-03-24","libelle":"Vente SZ-1085","debit":295.49,"credit":0,"source":"vente"},{"date":"2026-04-01","libelle":"Dépense — loyer","debit":0,"credit":689.85,"source":"depense"},{"date":"2026-04-05","libelle":"Dépense — web","debit":0,"credit":44.84,"source":"depense"},{"date":"2026-04-06","libelle":"Vente SZ-1091","debit":352.97,"credit":0,"source":"vente"},{"date":"2026-04-07","libelle":"Vente SZ-1087","debit":502.44,"credit":0,"source":"vente"},{"date":"2026-04-08","libelle":"Dépense — livraison","debit":0,"credit":214.72,"source":"depense"},{"date":"2026-04-10","libelle":"Dépense — honoraires","debit":0,"credit":1092.26,"source":"depense"},{"date":"2026-04-12","libelle":"Dépense — telecom","debit":0,"credit":71.4,"source":"depense"},{"date":"2026-04-15","libelle":"Dépense — pub","debit":0,"credit":298.94,"source":"depense"},{"date":"2026-04-21","libelle":"Vente SZ-1093","debit":140.96,"credit":0,"source":"vente"},{"date":"2026-04-23","libelle":"Vente SZ-1089","debit":163.21,"credit":0,"source":"vente"},{"date":"2026-04-25","libelle":"Vente SZ-1090","debit":149.75,"credit":0,"source":"vente"},{"date":"2026-04-27","libelle":"Vente SZ-1094","debit":117.22,"credit":0,"source":"vente"},{"date":"2026-05-01","libelle":"Dépense — loyer","debit":0,"credit":689.85,"source":"depense"},{"date":"2026-05-05","libelle":"Dépense — web","debit":0,"credit":44.84,"source":"depense"},{"date":"2026-05-06","libelle":"Vente SZ-1098","debit":377.12,"credit":0,"source":"vente"},{"date":"2026-05-07","libelle":"Vente SZ-1102","debit":640.41,"credit":0,"source":"vente"},{"date":"2026-05-09","libelle":"Dépense — bureau","debit":0,"credit":84.16,"source":"depense"},{"date":"2026-05-10","libelle":"Vente SZ-1096","debit":117.22,"credit":0,"source":"vente"},{"date":"2026-05-11","libelle":"Vente SZ-1095","debit":117.22,"credit":0,"source":"vente"},{"date":"2026-05-12","libelle":"Dépense — telecom","debit":0,"credit":71.4,"source":"depense"},{"date":"2026-05-16","libelle":"Vente SZ-1097","debit":332.28,"credit":0,"source":"vente"},{"date":"2026-05-16","libelle":"Vente SZ-1100","debit":128.72,"credit":0,"source":"vente"},{"date":"2026-05-20","libelle":"Dépense — emballage","debit":0,"credit":163.61,"source":"depense"},{"date":"2026-05-21","libelle":"Remboursement SZ-1080","debit":0,"credit":90.83,"source":"remboursement"},{"date":"2026-05-22","libelle":"Vente SZ-1101","debit":640.41,"credit":0,"source":"vente"},{"date":"2026-05-26","libelle":"Vente SZ-1099","debit":300.03,"credit":0,"source":"vente"},{"date":"2026-05-26","libelle":"Vente SZ-1103","debit":250.65,"credit":0,"source":"vente"},{"date":"2026-06-01","libelle":"Dépense — loyer","debit":0,"credit":689.85,"source":"depense"},{"date":"2026-06-04","libelle":"Vente SZ-1109","debit":251.16,"credit":0,"source":"vente"},{"date":"2026-06-05","libelle":"Dépense — web","debit":0,"credit":44.84,"source":"depense"},{"date":"2026-06-11","libelle":"Vente SZ-1106","debit":421.96,"credit":0,"source":"vente"},{"date":"2026-06-12","libelle":"Dépense — telecom","debit":0,"credit":71.4,"source":"depense"},{"date":"2026-06-15","libelle":"Dépense — pub","debit":0,"credit":298.94,"source":"depense"},{"date":"2026-06-17","libelle":"Vente SZ-1107","debit":308.13,"credit":0,"source":"vente"},{"date":"2026-06-17","libelle":"Vente SZ-1108","debit":358.67,"credit":0,"source":"vente"},{"date":"2026-06-17","libelle":"Dépense — repas","debit":0,"credit":99.46,"source":"depense"},{"date":"2026-06-22","libelle":"Vente SZ-1110","debit":117.22,"credit":0,"source":"vente"},{"date":"2026-06-24","libelle":"Vente SZ-1104","debit":260.94,"credit":0,"source":"vente"},{"date":"2026-06-25","libelle":"Vente SZ-1105","debit":261.91,"credit":0,"source":"vente"},{"date":"2026-06-30","libelle":"Retrait du propriétaire — juin","debit":0,"credit":1200,"source":"manuelle"},{"date":"2026-07-01","libelle":"Dépense — loyer","debit":0,"credit":689.85,"source":"depense"},{"date":"2026-07-03","libelle":"Vente SZ-1111","debit":117.22,"credit":0,"source":"vente"},{"date":"2026-07-05","libelle":"Dépense — web","debit":0,"credit":44.84,"source":"depense"},{"date":"2026-07-06","libelle":"Vente SZ-1113","debit":128.72,"credit":0,"source":"vente"},{"date":"2026-07-06","libelle":"Vente SZ-1117","debit":778.38,"credit":0,"source":"vente"},{"date":"2026-07-08","libelle":"Vente SZ-1116","debit":128.72,"credit":0,"source":"vente"},{"date":"2026-07-08","libelle":"Dépense — livraison","debit":0,"credit":214.72,"source":"depense"},{"date":"2026-07-12","libelle":"Dépense — telecom","debit":0,"credit":71.4,"source":"depense"},{"date":"2026-07-23","libelle":"Vente SZ-1115","debit":480.6,"credit":0,"source":"vente"},{"date":"2026-07-24","libelle":"Vente SZ-1114","debit":169.3,"credit":0,"source":"vente"},{"date":"2026-07-30","libelle":"Remboursement SZ-1111","debit":0,"credit":102.33,"source":"remboursement"},{"date":"2026-08-01","libelle":"Dépense — loyer","debit":0,"credit":689.85,"source":"depense"},{"date":"2026-08-05","libelle":"Dépense — web","debit":0,"credit":44.84,"source":"depense"},{"date":"2026-08-06","libelle":"Vente SZ-1124","debit":128.72,"credit":0,"source":"vente"},{"date":"2026-08-08","libelle":"Vente SZ-1125","debit":319.63,"credit":0,"source":"vente"},{"date":"2026-08-09","libelle":"Vente SZ-1120","debit":205.81,"credit":0,"source":"vente"},{"date":"2026-08-11","libelle":"Vente SZ-1121","debit":163.21,"credit":0,"source":"vente"},{"date":"2026-08-12","libelle":"Vente SZ-1119","debit":179.08,"credit":0,"source":"vente"},{"date":"2026-08-12","libelle":"Dépense — telecom","debit":0,"credit":71.4,"source":"depense"},{"date":"2026-08-15","libelle":"Dépense — pub","debit":0,"credit":298.94,"source":"depense"},{"date":"2026-08-17","libelle":"Vente SZ-1122","debit":434.61,"credit":0,"source":"vente"},{"date":"2026-08-19","libelle":"Vente SZ-1123","debit":163.21,"credit":0,"source":"vente"},{"date":"2026-08-20","libelle":"Dépense — emballage","debit":0,"credit":163.61,"source":"depense"},{"date":"2026-08-22","libelle":"Achat de marchandise — stock","debit":0,"credit":2759.4,"source":"depense"},{"date":"2026-08-24","libelle":"Vente SZ-1118","debit":456.45,"credit":0,"source":"vente"},{"date":"2026-08-31","libelle":"Frais bancaires non saisis — août (relevé Desjardins)","debit":0,"credit":24.95,"source":"manuelle"},{"date":"2026-09-01","libelle":"Dépense — loyer","debit":0,"credit":689.85,"source":"depense"},{"date":"2026-09-05","libelle":"Dépense — web","debit":0,"credit":44.84,"source":"depense"},{"date":"2026-09-09","libelle":"Vente SZ-1128","debit":283.99,"credit":0,"source":"vente"},{"date":"2026-09-10","libelle":"Dépense — interets","debit":0,"credit":38.5,"source":"depense"},{"date":"2026-09-12","libelle":"Vente SZ-1130","debit":480.6,"credit":0,"source":"vente"},{"date":"2026-09-12","libelle":"Dépense — telecom","debit":0,"credit":71.4,"source":"depense"},{"date":"2026-09-15","libelle":"Vente SZ-1131","debit":467.95,"credit":0,"source":"vente"},{"date":"2026-09-23","libelle":"Vente SZ-1129","debit":128.72,"credit":0,"source":"vente"},{"date":"2026-09-24","libelle":"Vente SZ-1126","debit":505.26,"credit":0,"source":"vente"},{"date":"2026-09-26","libelle":"Vente SZ-1127","debit":117.22,"credit":0,"source":"vente"}]},{"code":"1200","nom":"Stock de marchandises","type":"actif","ligne":null,"sensAttendu":"debit","debit":5294,"credit":5541,"solde":-247,"mouvements":[{"date":"2026-01-06","libelle":"Coût des marchandises — SZ-1071","debit":0,"credit":112,"source":"cmv"},{"date":"2026-01-10","libelle":"Coût des marchandises — SZ-1070","debit":0,"credit":71,"source":"cmv"},{"date":"2026-01-11","libelle":"Coût des marchandises — SZ-1073","debit":0,"credit":90,"source":"cmv"},{"date":"2026-01-13","libelle":"Coût des marchandises — SZ-1072","debit":0,"credit":115,"source":"cmv"},{"date":"2026-01-16","libelle":"Coût des marchandises — SZ-1069","debit":0,"credit":31,"source":"cmv"},{"date":"2026-01-21","libelle":"Coût des marchandises — SZ-1074","debit":0,"credit":119,"source":"cmv"},{"date":"2026-02-01","libelle":"Coût des marchandises — SZ-1076","debit":0,"credit":148,"source":"cmv"},{"date":"2026-02-10","libelle":"Coût des marchandises — SZ-1078","debit":0,"credit":125,"source":"cmv"},{"date":"2026-02-12","libelle":"Retour au stock — SZ-1072","debit":36,"credit":0,"source":"cmv-retour"},{"date":"2026-02-20","libelle":"Coût des marchandises — SZ-1077","debit":0,"credit":71,"source":"cmv"},{"date":"2026-02-22","libelle":"Coût des marchandises — SZ-1075","debit":0,"credit":27,"source":"cmv"},{"date":"2026-02-26","libelle":"Coût des marchandises — SZ-1079","debit":0,"credit":107,"source":"cmv"},{"date":"2026-03-03","libelle":"Coût des marchandises — SZ-1083","debit":0,"credit":112,"source":"cmv"},{"date":"2026-03-03","libelle":"Achat de marchandise — stock","debit":2800,"credit":0,"source":"depense"},{"date":"2026-03-06","libelle":"Coût des marchandises — SZ-1081","debit":0,"credit":31,"source":"cmv"},{"date":"2026-03-09","libelle":"Coût des marchandises — SZ-1082","debit":0,"credit":112,"source":"cmv"},{"date":"2026-03-11","libelle":"Coût des marchandises — SZ-1084","debit":0,"credit":160,"source":"cmv"},{"date":"2026-03-14","libelle":"Coût des marchandises — SZ-1080","debit":0,"credit":27,"source":"cmv"},{"date":"2026-03-14","libelle":"Coût des marchandises — SZ-1086","debit":0,"credit":71,"source":"cmv"},{"date":"2026-03-24","libelle":"Coût des marchandises — SZ-1085","debit":0,"credit":79,"source":"cmv"},{"date":"2026-04-06","libelle":"Coût des marchandises — SZ-1091","debit":0,"credit":111,"source":"cmv"},{"date":"2026-04-07","libelle":"Coût des marchandises — SZ-1087","debit":0,"credit":167,"source":"cmv"},{"date":"2026-04-21","libelle":"Coût des marchandises — SZ-1093","debit":0,"credit":48,"source":"cmv"},{"date":"2026-04-23","libelle":"Coût des marchandises — SZ-1089","debit":0,"credit":48,"source":"cmv"},{"date":"2026-04-25","libelle":"Coût des marchandises — SZ-1090","debit":0,"credit":36,"source":"cmv"},{"date":"2026-04-27","libelle":"Coût des marchandises — SZ-1094","debit":0,"credit":31,"source":"cmv"},{"date":"2026-05-06","libelle":"Coût des marchandises — SZ-1098","debit":0,"credit":112,"source":"cmv"},{"date":"2026-05-07","libelle":"Coût des marchandises — SZ-1102","debit":0,"credit":214,"source":"cmv"},{"date":"2026-05-10","libelle":"Coût des marchandises — SZ-1096","debit":0,"credit":31,"source":"cmv"},{"date":"2026-05-11","libelle":"Coût des marchandises — SZ-1095","debit":0,"credit":31,"source":"cmv"},{"date":"2026-05-16","libelle":"Coût des marchandises — SZ-1097","debit":0,"credit":112,"source":"cmv"},{"date":"2026-05-16","libelle":"Coût des marchandises — SZ-1100","debit":0,"credit":36,"source":"cmv"},{"date":"2026-05-21","libelle":"Retour au stock — SZ-1080","debit":27,"credit":0,"source":"cmv-retour"},{"date":"2026-05-22","libelle":"Coût des marchandises — SZ-1101","debit":0,"credit":214,"source":"cmv"},{"date":"2026-05-26","libelle":"Coût des marchandises — SZ-1099","debit":0,"credit":111,"source":"cmv"},{"date":"2026-05-26","libelle":"Coût des marchandises — SZ-1103","debit":0,"credit":79,"source":"cmv"},{"date":"2026-06-04","libelle":"Coût des marchandises — SZ-1109","debit":0,"credit":90,"source":"cmv"},{"date":"2026-06-11","libelle":"Coût des marchandises — SZ-1106","debit":0,"credit":138,"source":"cmv"},{"date":"2026-06-17","libelle":"Coût des marchandises — SZ-1107","debit":0,"credit":102,"source":"cmv"},{"date":"2026-06-17","libelle":"Coût des marchandises — SZ-1108","debit":0,"credit":138,"source":"cmv"},{"date":"2026-06-22","libelle":"Coût des marchandises — SZ-1110","debit":0,"credit":31,"source":"cmv"},{"date":"2026-06-24","libelle":"Coût des marchandises — SZ-1104","debit":0,"credit":84,"source":"cmv"},{"date":"2026-06-25","libelle":"Coût des marchandises — SZ-1105","debit":0,"credit":102,"source":"cmv"},{"date":"2026-07-03","libelle":"Coût des marchandises — SZ-1111","debit":0,"credit":31,"source":"cmv"},{"date":"2026-07-06","libelle":"Coût des marchandises — SZ-1113","debit":0,"credit":36,"source":"cmv"},{"date":"2026-07-06","libelle":"Coût des marchandises — SZ-1117","debit":0,"credit":260,"source":"cmv"},{"date":"2026-07-08","libelle":"Coût des marchandises — SZ-1116","debit":0,"credit":36,"source":"cmv"},{"date":"2026-07-23","libelle":"Coût des marchandises — SZ-1115","debit":0,"credit":160,"source":"cmv"},{"date":"2026-07-24","libelle":"Coût des marchandises — SZ-1114","debit":0,"credit":54,"source":"cmv"},{"date":"2026-07-30","libelle":"Retour au stock — SZ-1111","debit":31,"credit":0,"source":"cmv-retour"},{"date":"2026-08-06","libelle":"Coût des marchandises — SZ-1124","debit":0,"credit":36,"source":"cmv"},{"date":"2026-08-08","libelle":"Coût des marchandises — SZ-1125","debit":0,"credit":107,"source":"cmv"},{"date":"2026-08-09","libelle":"Coût des marchandises — SZ-1120","debit":0,"credit":71,"source":"cmv"},{"date":"2026-08-11","libelle":"Coût des marchandises — SZ-1121","debit":0,"credit":48,"source":"cmv"},{"date":"2026-08-12","libelle":"Coût des marchandises — SZ-1119","debit":0,"credit":58,"source":"cmv"},{"date":"2026-08-17","libelle":"Coût des marchandises — SZ-1122","debit":0,"credit":143,"source":"cmv"},{"date":"2026-08-19","libelle":"Coût des marchandises — SZ-1123","debit":0,"credit":48,"source":"cmv"},{"date":"2026-08-22","libelle":"Achat de marchandise — stock","debit":2400,"credit":0,"source":"depense"},{"date":"2026-08-24","libelle":"Coût des marchandises — SZ-1118","debit":0,"credit":142,"source":"cmv"},{"date":"2026-09-09","libelle":"Coût des marchandises — SZ-1128","debit":0,"credit":75,"source":"cmv"},{"date":"2026-09-12","libelle":"Coût des marchandises — SZ-1130","debit":0,"credit":160,"source":"cmv"},{"date":"2026-09-15","libelle":"Coût des marchandises — SZ-1131","debit":0,"credit":139,"source":"cmv"},{"date":"2026-09-23","libelle":"Coût des marchandises — SZ-1129","debit":0,"credit":36,"source":"cmv"},{"date":"2026-09-24","libelle":"Coût des marchandises — SZ-1126","debit":0,"credit":196,"source":"cmv"},{"date":"2026-09-26","libelle":"Coût des marchandises — SZ-1127","debit":0,"credit":31,"source":"cmv"}]},{"code":"1300","nom":"TPS et TVQ à recevoir (CTI/RTI)","type":"actif","ligne":null,"sensAttendu":"debit","debit":2193.39,"credit":0,"solde":2193.39,"mouvements":[{"date":"2026-01-01","libelle":"Dépense — loyer","debit":89.85,"credit":0,"source":"depense"},{"date":"2026-01-05","libelle":"Dépense — web","debit":5.84,"credit":0,"source":"depense"},{"date":"2026-01-08","libelle":"Dépense — livraison","debit":27.97,"credit":0,"source":"depense"},{"date":"2026-01-12","libelle":"Dépense — telecom","debit":9.3,"credit":0,"source":"depense"},{"date":"2026-02-01","libelle":"Dépense — loyer","debit":89.85,"credit":0,"source":"depense"},{"date":"2026-02-05","libelle":"Dépense — web","debit":5.84,"credit":0,"source":"depense"},{"date":"2026-02-12","libelle":"Dépense — telecom","debit":9.3,"credit":0,"source":"depense"},{"date":"2026-02-15","libelle":"Dépense — pub","debit":38.94,"credit":0,"source":"depense"},{"date":"2026-02-20","libelle":"Dépense — emballage","debit":21.31,"credit":0,"source":"depense"},{"date":"2026-03-01","libelle":"Dépense — loyer","debit":89.85,"credit":0,"source":"depense"},{"date":"2026-03-03","libelle":"Achat de marchandise — stock","debit":419.3,"credit":0,"source":"depense"},{"date":"2026-03-05","libelle":"Dépense — web","debit":5.84,"credit":0,"source":"depense"},{"date":"2026-03-12","libelle":"Dépense — telecom","debit":9.3,"credit":0,"source":"depense"},{"date":"2026-04-01","libelle":"Dépense — loyer","debit":89.85,"credit":0,"source":"depense"},{"date":"2026-04-05","libelle":"Dépense — web","debit":5.84,"credit":0,"source":"depense"},{"date":"2026-04-08","libelle":"Dépense — livraison","debit":27.97,"credit":0,"source":"depense"},{"date":"2026-04-10","libelle":"Dépense — honoraires","debit":142.26,"credit":0,"source":"depense"},{"date":"2026-04-12","libelle":"Dépense — telecom","debit":9.3,"credit":0,"source":"depense"},{"date":"2026-04-15","libelle":"Dépense — pub","debit":38.94,"credit":0,"source":"depense"},{"date":"2026-05-01","libelle":"Dépense — loyer","debit":89.85,"credit":0,"source":"depense"},{"date":"2026-05-05","libelle":"Dépense — web","debit":5.84,"credit":0,"source":"depense"},{"date":"2026-05-09","libelle":"Dépense — bureau","debit":10.96,"credit":0,"source":"depense"},{"date":"2026-05-12","libelle":"Dépense — telecom","debit":9.3,"credit":0,"source":"depense"},{"date":"2026-05-20","libelle":"Dépense — emballage","debit":21.31,"credit":0,"source":"depense"},{"date":"2026-06-01","libelle":"Dépense — loyer","debit":89.85,"credit":0,"source":"depense"},{"date":"2026-06-05","libelle":"Dépense — web","debit":5.84,"credit":0,"source":"depense"},{"date":"2026-06-12","libelle":"Dépense — telecom","debit":9.3,"credit":0,"source":"depense"},{"date":"2026-06-15","libelle":"Dépense — pub","debit":38.94,"credit":0,"source":"depense"},{"date":"2026-06-17","libelle":"Dépense — repas","debit":12.96,"credit":0,"source":"depense"},{"date":"2026-07-01","libelle":"Dépense — loyer","debit":89.85,"credit":0,"source":"depense"},{"date":"2026-07-05","libelle":"Dépense — web","debit":5.84,"credit":0,"source":"depense"},{"date":"2026-07-08","libelle":"Dépense — livraison","debit":27.97,"credit":0,"source":"depense"},{"date":"2026-07-12","libelle":"Dépense — telecom","debit":9.3,"credit":0,"source":"depense"},{"date":"2026-08-01","libelle":"Dépense — loyer","debit":89.85,"credit":0,"source":"depense"},{"date":"2026-08-05","libelle":"Dépense — web","debit":5.84,"credit":0,"source":"depense"},{"date":"2026-08-12","libelle":"Dépense — telecom","debit":9.3,"credit":0,"source":"depense"},{"date":"2026-08-15","libelle":"Dépense — pub","debit":38.94,"credit":0,"source":"depense"},{"date":"2026-08-20","libelle":"Dépense — emballage","debit":21.31,"credit":0,"source":"depense"},{"date":"2026-08-22","libelle":"Achat de marchandise — stock","debit":359.4,"credit":0,"source":"depense"},{"date":"2026-09-01","libelle":"Dépense — loyer","debit":89.85,"credit":0,"source":"depense"},{"date":"2026-09-05","libelle":"Dépense — web","debit":5.84,"credit":0,"source":"depense"},{"date":"2026-09-12","libelle":"Dépense — telecom","debit":9.3,"credit":0,"source":"depense"}]},{"code":"2300","nom":"TPS à remettre","type":"passif","ligne":null,"sensAttendu":"credit","debit":13.35,"credit":744.18,"solde":730.83,"mouvements":[{"date":"2026-01-06","libelle":"Vente SZ-1071","debit":0,"credit":12.28,"source":"vente"},{"date":"2026-01-10","libelle":"Vente SZ-1070","debit":0,"credit":8.95,"source":"vente"},{"date":"2026-01-11","libelle":"Vente SZ-1073","debit":0,"credit":10.92,"source":"vente"},{"date":"2026-01-13","libelle":"Vente SZ-1072","debit":0,"credit":15.85,"source":"vente"},{"date":"2026-01-16","libelle":"Vente SZ-1069","debit":0,"credit":5.1,"source":"vente"},{"date":"2026-01-21","libelle":"Vente SZ-1074","debit":0,"credit":13.09,"source":"vente"},{"date":"2026-02-01","libelle":"Vente SZ-1076","debit":0,"credit":19.4,"source":"vente"},{"date":"2026-02-10","libelle":"Vente SZ-1078","debit":0,"credit":16.85,"source":"vente"},{"date":"2026-02-12","libelle":"Remboursement SZ-1072","debit":4.95,"credit":0,"source":"remboursement"},{"date":"2026-02-20","libelle":"Vente SZ-1077","debit":0,"credit":10.9,"source":"vente"},{"date":"2026-02-22","libelle":"Vente SZ-1075","debit":0,"credit":6.55,"source":"vente"},{"date":"2026-02-26","libelle":"Vente SZ-1079","debit":0,"credit":13.9,"source":"vente"},{"date":"2026-03-03","libelle":"Vente SZ-1083","debit":0,"credit":14.45,"source":"vente"},{"date":"2026-03-06","libelle":"Vente SZ-1081","debit":0,"credit":5.1,"source":"vente"},{"date":"2026-03-09","libelle":"Vente SZ-1082","debit":0,"credit":18.35,"source":"vente"},{"date":"2026-03-11","libelle":"Vente SZ-1084","debit":0,"credit":17.77,"source":"vente"},{"date":"2026-03-14","libelle":"Vente SZ-1080","debit":0,"credit":4.6,"source":"vente"},{"date":"2026-03-14","libelle":"Vente SZ-1086","debit":0,"credit":8.95,"source":"vente"},{"date":"2026-03-24","libelle":"Vente SZ-1085","debit":0,"credit":12.85,"source":"vente"},{"date":"2026-04-06","libelle":"Vente SZ-1091","debit":0,"credit":15.35,"source":"vente"},{"date":"2026-04-07","libelle":"Vente SZ-1087","debit":0,"credit":21.85,"source":"vente"},{"date":"2026-04-21","libelle":"Vente SZ-1093","debit":0,"credit":6.13,"source":"vente"},{"date":"2026-04-23","libelle":"Vente SZ-1089","debit":0,"credit":7.1,"source":"vente"},{"date":"2026-04-25","libelle":"Vente SZ-1090","debit":0,"credit":6.51,"source":"vente"},{"date":"2026-04-27","libelle":"Vente SZ-1094","debit":0,"credit":5.1,"source":"vente"},{"date":"2026-05-06","libelle":"Vente SZ-1098","debit":0,"credit":16.4,"source":"vente"},{"date":"2026-05-07","libelle":"Vente SZ-1102","debit":0,"credit":27.85,"source":"vente"},{"date":"2026-05-10","libelle":"Vente SZ-1096","debit":0,"credit":5.1,"source":"vente"},{"date":"2026-05-11","libelle":"Vente SZ-1095","debit":0,"credit":5.1,"source":"vente"},{"date":"2026-05-16","libelle":"Vente SZ-1097","debit":0,"credit":14.45,"source":"vente"},{"date":"2026-05-16","libelle":"Vente SZ-1100","debit":0,"credit":5.6,"source":"vente"},{"date":"2026-05-21","libelle":"Remboursement SZ-1080","debit":3.95,"credit":0,"source":"remboursement"},{"date":"2026-05-22","libelle":"Vente SZ-1101","debit":0,"credit":27.85,"source":"vente"},{"date":"2026-05-26","libelle":"Vente SZ-1099","debit":0,"credit":13.05,"source":"vente"},{"date":"2026-05-26","libelle":"Vente SZ-1103","debit":0,"credit":10.9,"source":"vente"},{"date":"2026-06-04","libelle":"Vente SZ-1109","debit":0,"credit":10.92,"source":"vente"},{"date":"2026-06-11","libelle":"Vente SZ-1106","debit":0,"credit":18.35,"source":"vente"},{"date":"2026-06-17","libelle":"Vente SZ-1107","debit":0,"credit":13.4,"source":"vente"},{"date":"2026-06-17","libelle":"Vente SZ-1108","debit":0,"credit":15.6,"source":"vente"},{"date":"2026-06-22","libelle":"Vente SZ-1110","debit":0,"credit":5.1,"source":"vente"},{"date":"2026-06-24","libelle":"Vente SZ-1104","debit":0,"credit":11.35,"source":"vente"},{"date":"2026-06-25","libelle":"Vente SZ-1105","debit":0,"credit":11.39,"source":"vente"},{"date":"2026-07-03","libelle":"Vente SZ-1111","debit":0,"credit":5.1,"source":"vente"},{"date":"2026-07-06","libelle":"Vente SZ-1113","debit":0,"credit":5.6,"source":"vente"},{"date":"2026-07-06","libelle":"Vente SZ-1117","debit":0,"credit":33.85,"source":"vente"},{"date":"2026-07-08","libelle":"Vente SZ-1116","debit":0,"credit":5.6,"source":"vente"},{"date":"2026-07-23","libelle":"Vente SZ-1115","debit":0,"credit":20.9,"source":"vente"},{"date":"2026-07-24","libelle":"Vente SZ-1114","debit":0,"credit":7.36,"source":"vente"},{"date":"2026-07-30","libelle":"Remboursement SZ-1111","debit":4.45,"credit":0,"source":"remboursement"},{"date":"2026-08-06","libelle":"Vente SZ-1124","debit":0,"credit":5.6,"source":"vente"},{"date":"2026-08-08","libelle":"Vente SZ-1125","debit":0,"credit":13.9,"source":"vente"},{"date":"2026-08-09","libelle":"Vente SZ-1120","debit":0,"credit":8.95,"source":"vente"},{"date":"2026-08-11","libelle":"Vente SZ-1121","debit":0,"credit":7.1,"source":"vente"},{"date":"2026-08-12","libelle":"Vente SZ-1119","debit":0,"credit":7.79,"source":"vente"},{"date":"2026-08-17","libelle":"Vente SZ-1122","debit":0,"credit":18.9,"source":"vente"},{"date":"2026-08-19","libelle":"Vente SZ-1123","debit":0,"credit":7.1,"source":"vente"},{"date":"2026-08-24","libelle":"Vente SZ-1118","debit":0,"credit":19.85,"source":"vente"},{"date":"2026-09-09","libelle":"Vente SZ-1128","debit":0,"credit":12.35,"source":"vente"},{"date":"2026-09-12","libelle":"Vente SZ-1130","debit":0,"credit":20.9,"source":"vente"},{"date":"2026-09-15","libelle":"Vente SZ-1131","debit":0,"credit":20.35,"source":"vente"},{"date":"2026-09-23","libelle":"Vente SZ-1129","debit":0,"credit":5.6,"source":"vente"},{"date":"2026-09-24","libelle":"Vente SZ-1126","debit":0,"credit":21.97,"source":"vente"},{"date":"2026-09-26","libelle":"Vente SZ-1127","debit":0,"credit":5.1,"source":"vente"}]},{"code":"2310","nom":"TVQ à remettre","type":"passif","ligne":null,"sensAttendu":"credit","debit":26.64,"credit":1484.61,"solde":1457.97,"mouvements":[{"date":"2026-01-06","libelle":"Vente SZ-1071","debit":0,"credit":24.5,"source":"vente"},{"date":"2026-01-10","libelle":"Vente SZ-1070","debit":0,"credit":17.86,"source":"vente"},{"date":"2026-01-11","libelle":"Vente SZ-1073","debit":0,"credit":21.79,"source":"vente"},{"date":"2026-01-13","libelle":"Vente SZ-1072","debit":0,"credit":31.62,"source":"vente"},{"date":"2026-01-16","libelle":"Vente SZ-1069","debit":0,"credit":10.17,"source":"vente"},{"date":"2026-01-21","libelle":"Vente SZ-1074","debit":0,"credit":26.11,"source":"vente"},{"date":"2026-02-01","libelle":"Vente SZ-1076","debit":0,"credit":38.7,"source":"vente"},{"date":"2026-02-10","libelle":"Vente SZ-1078","debit":0,"credit":33.62,"source":"vente"},{"date":"2026-02-12","libelle":"Remboursement SZ-1072","debit":9.88,"credit":0,"source":"remboursement"},{"date":"2026-02-20","libelle":"Vente SZ-1077","debit":0,"credit":21.75,"source":"vente"},{"date":"2026-02-22","libelle":"Vente SZ-1075","debit":0,"credit":13.06,"source":"vente"},{"date":"2026-02-26","libelle":"Vente SZ-1079","debit":0,"credit":27.73,"source":"vente"},{"date":"2026-03-03","libelle":"Vente SZ-1083","debit":0,"credit":28.83,"source":"vente"},{"date":"2026-03-06","libelle":"Vente SZ-1081","debit":0,"credit":10.17,"source":"vente"},{"date":"2026-03-09","libelle":"Vente SZ-1082","debit":0,"credit":36.61,"source":"vente"},{"date":"2026-03-11","libelle":"Vente SZ-1084","debit":0,"credit":35.44,"source":"vente"},{"date":"2026-03-14","libelle":"Vente SZ-1080","debit":0,"credit":9.17,"source":"vente"},{"date":"2026-03-14","libelle":"Vente SZ-1086","debit":0,"credit":17.86,"source":"vente"},{"date":"2026-03-24","libelle":"Vente SZ-1085","debit":0,"credit":25.64,"source":"vente"},{"date":"2026-04-06","libelle":"Vente SZ-1091","debit":0,"credit":30.62,"source":"vente"},{"date":"2026-04-07","libelle":"Vente SZ-1087","debit":0,"credit":43.59,"source":"vente"},{"date":"2026-04-21","libelle":"Vente SZ-1093","debit":0,"credit":12.23,"source":"vente"},{"date":"2026-04-23","libelle":"Vente SZ-1089","debit":0,"credit":14.16,"source":"vente"},{"date":"2026-04-25","libelle":"Vente SZ-1090","debit":0,"credit":12.99,"source":"vente"},{"date":"2026-04-27","libelle":"Vente SZ-1094","debit":0,"credit":10.17,"source":"vente"},{"date":"2026-05-06","libelle":"Vente SZ-1098","debit":0,"credit":32.72,"source":"vente"},{"date":"2026-05-07","libelle":"Vente SZ-1102","debit":0,"credit":55.56,"source":"vente"},{"date":"2026-05-10","libelle":"Vente SZ-1096","debit":0,"credit":10.17,"source":"vente"},{"date":"2026-05-11","libelle":"Vente SZ-1095","debit":0,"credit":10.17,"source":"vente"},{"date":"2026-05-16","libelle":"Vente SZ-1097","debit":0,"credit":28.83,"source":"vente"},{"date":"2026-05-16","libelle":"Vente SZ-1100","debit":0,"credit":11.17,"source":"vente"},{"date":"2026-05-21","libelle":"Remboursement SZ-1080","debit":7.88,"credit":0,"source":"remboursement"},{"date":"2026-05-22","libelle":"Vente SZ-1101","debit":0,"credit":55.56,"source":"vente"},{"date":"2026-05-26","libelle":"Vente SZ-1099","debit":0,"credit":26.03,"source":"vente"},{"date":"2026-05-26","libelle":"Vente SZ-1103","debit":0,"credit":21.75,"source":"vente"},{"date":"2026-06-04","libelle":"Vente SZ-1109","debit":0,"credit":21.79,"source":"vente"},{"date":"2026-06-11","libelle":"Vente SZ-1106","debit":0,"credit":36.61,"source":"vente"},{"date":"2026-06-17","libelle":"Vente SZ-1107","debit":0,"credit":26.73,"source":"vente"},{"date":"2026-06-17","libelle":"Vente SZ-1108","debit":0,"credit":31.12,"source":"vente"},{"date":"2026-06-22","libelle":"Vente SZ-1110","debit":0,"credit":10.17,"source":"vente"},{"date":"2026-06-24","libelle":"Vente SZ-1104","debit":0,"credit":22.64,"source":"vente"},{"date":"2026-06-25","libelle":"Vente SZ-1105","debit":0,"credit":22.72,"source":"vente"},{"date":"2026-07-03","libelle":"Vente SZ-1111","debit":0,"credit":10.17,"source":"vente"},{"date":"2026-07-06","libelle":"Vente SZ-1113","debit":0,"credit":11.17,"source":"vente"},{"date":"2026-07-06","libelle":"Vente SZ-1117","debit":0,"credit":67.53,"source":"vente"},{"date":"2026-07-08","libelle":"Vente SZ-1116","debit":0,"credit":11.17,"source":"vente"},{"date":"2026-07-23","libelle":"Vente SZ-1115","debit":0,"credit":41.7,"source":"vente"},{"date":"2026-07-24","libelle":"Vente SZ-1114","debit":0,"credit":14.69,"source":"vente"},{"date":"2026-07-30","libelle":"Remboursement SZ-1111","debit":8.88,"credit":0,"source":"remboursement"},{"date":"2026-08-06","libelle":"Vente SZ-1124","debit":0,"credit":11.17,"source":"vente"},{"date":"2026-08-08","libelle":"Vente SZ-1125","debit":0,"credit":27.73,"source":"vente"},{"date":"2026-08-09","libelle":"Vente SZ-1120","debit":0,"credit":17.86,"source":"vente"},{"date":"2026-08-11","libelle":"Vente SZ-1121","debit":0,"credit":14.16,"source":"vente"},{"date":"2026-08-12","libelle":"Vente SZ-1119","debit":0,"credit":15.54,"source":"vente"},{"date":"2026-08-17","libelle":"Vente SZ-1122","debit":0,"credit":37.71,"source":"vente"},{"date":"2026-08-19","libelle":"Vente SZ-1123","debit":0,"credit":14.16,"source":"vente"},{"date":"2026-08-24","libelle":"Vente SZ-1118","debit":0,"credit":39.6,"source":"vente"},{"date":"2026-09-09","libelle":"Vente SZ-1128","debit":0,"credit":24.64,"source":"vente"},{"date":"2026-09-12","libelle":"Vente SZ-1130","debit":0,"credit":41.7,"source":"vente"},{"date":"2026-09-15","libelle":"Vente SZ-1131","debit":0,"credit":40.6,"source":"vente"},{"date":"2026-09-23","libelle":"Vente SZ-1129","debit":0,"credit":11.17,"source":"vente"},{"date":"2026-09-24","libelle":"Vente SZ-1126","debit":0,"credit":43.84,"source":"vente"},{"date":"2026-09-26","libelle":"Vente SZ-1127","debit":0,"credit":10.17,"source":"vente"}]},{"code":"3000","nom":"Capital du propriétaire","type":"capitaux","ligne":null,"sensAttendu":"credit","debit":0,"credit":0,"solde":0,"mouvements":[]},{"code":"3100","nom":"Apports du propriétaire","type":"capitaux","ligne":null,"sensAttendu":"credit","debit":0,"credit":5000,"solde":5000,"mouvements":[{"date":"2026-01-02","libelle":"Apport du propriétaire — fonds de roulement","debit":0,"credit":5000,"source":"manuelle"}]},{"code":"3200","nom":"Retraits du propriétaire","type":"capitaux","ligne":null,"sensAttendu":"debit","debit":1200,"credit":0,"solde":-1200,"mouvements":[{"date":"2026-06-30","libelle":"Retrait du propriétaire — juin","debit":1200,"credit":0,"source":"manuelle"}]},{"code":"4000","nom":"Ventes de marchandises","type":"produit","ligne":null,"sensAttendu":"credit","debit":0,"credit":15175,"solde":15175,"mouvements":[{"date":"2026-01-06","libelle":"Vente SZ-1071","debit":0,"credit":289,"source":"vente"},{"date":"2026-01-10","libelle":"Vente SZ-1070","debit":0,"credit":179,"source":"vente"},{"date":"2026-01-11","libelle":"Vente SZ-1073","debit":0,"credit":257,"source":"vente"},{"date":"2026-01-13","libelle":"Vente SZ-1072","debit":0,"credit":317,"source":"vente"},{"date":"2026-01-16","libelle":"Vente SZ-1069","debit":0,"credit":89,"source":"vente"},{"date":"2026-01-21","libelle":"Vente SZ-1074","debit":0,"credit":308,"source":"vente"},{"date":"2026-02-01","libelle":"Vente SZ-1076","debit":0,"credit":388,"source":"vente"},{"date":"2026-02-10","libelle":"Vente SZ-1078","debit":0,"credit":337,"source":"vente"},{"date":"2026-02-20","libelle":"Vente SZ-1077","debit":0,"credit":218,"source":"vente"},{"date":"2026-02-22","libelle":"Vente SZ-1075","debit":0,"credit":118,"source":"vente"},{"date":"2026-02-26","libelle":"Vente SZ-1079","debit":0,"credit":278,"source":"vente"},{"date":"2026-03-03","libelle":"Vente SZ-1083","debit":0,"credit":289,"source":"vente"},{"date":"2026-03-06","libelle":"Vente SZ-1081","debit":0,"credit":89,"source":"vente"},{"date":"2026-03-09","libelle":"Vente SZ-1082","debit":0,"credit":367,"source":"vente"},{"date":"2026-03-11","libelle":"Vente SZ-1084","debit":0,"credit":418,"source":"vente"},{"date":"2026-03-14","libelle":"Vente SZ-1080","debit":0,"credit":79,"source":"vente"},{"date":"2026-03-14","libelle":"Vente SZ-1086","debit":0,"credit":179,"source":"vente"},{"date":"2026-03-24","libelle":"Vente SZ-1085","debit":0,"credit":257,"source":"vente"},{"date":"2026-04-06","libelle":"Vente SZ-1091","debit":0,"credit":307,"source":"vente"},{"date":"2026-04-07","libelle":"Vente SZ-1087","debit":0,"credit":437,"source":"vente"},{"date":"2026-04-21","libelle":"Vente SZ-1093","debit":0,"credit":129,"source":"vente"},{"date":"2026-04-23","libelle":"Vente SZ-1089","debit":0,"credit":129,"source":"vente"},{"date":"2026-04-25","libelle":"Vente SZ-1090","debit":0,"credit":138,"source":"vente"},{"date":"2026-04-27","libelle":"Vente SZ-1094","debit":0,"credit":89,"source":"vente"},{"date":"2026-05-06","libelle":"Vente SZ-1098","debit":0,"credit":328,"source":"vente"},{"date":"2026-05-07","libelle":"Vente SZ-1102","debit":0,"credit":557,"source":"vente"},{"date":"2026-05-10","libelle":"Vente SZ-1096","debit":0,"credit":89,"source":"vente"},{"date":"2026-05-11","libelle":"Vente SZ-1095","debit":0,"credit":89,"source":"vente"},{"date":"2026-05-16","libelle":"Vente SZ-1097","debit":0,"credit":289,"source":"vente"},{"date":"2026-05-16","libelle":"Vente SZ-1100","debit":0,"credit":99,"source":"vente"},{"date":"2026-05-22","libelle":"Vente SZ-1101","debit":0,"credit":557,"source":"vente"},{"date":"2026-05-26","libelle":"Vente SZ-1099","debit":0,"credit":307,"source":"vente"},{"date":"2026-05-26","libelle":"Vente SZ-1103","debit":0,"credit":218,"source":"vente"},{"date":"2026-06-04","libelle":"Vente SZ-1109","debit":0,"credit":257,"source":"vente"},{"date":"2026-06-11","libelle":"Vente SZ-1106","debit":0,"credit":367,"source":"vente"},{"date":"2026-06-17","libelle":"Vente SZ-1107","debit":0,"credit":268,"source":"vente"},{"date":"2026-06-17","libelle":"Vente SZ-1108","debit":0,"credit":367,"source":"vente"},{"date":"2026-06-22","libelle":"Vente SZ-1110","debit":0,"credit":89,"source":"vente"},{"date":"2026-06-24","libelle":"Vente SZ-1104","debit":0,"credit":267,"source":"vente"},{"date":"2026-06-25","libelle":"Vente SZ-1105","debit":0,"credit":268,"source":"vente"},{"date":"2026-07-03","libelle":"Vente SZ-1111","debit":0,"credit":89,"source":"vente"},{"date":"2026-07-06","libelle":"Vente SZ-1113","debit":0,"credit":99,"source":"vente"},{"date":"2026-07-06","libelle":"Vente SZ-1117","debit":0,"credit":677,"source":"vente"},{"date":"2026-07-08","libelle":"Vente SZ-1116","debit":0,"credit":99,"source":"vente"},{"date":"2026-07-23","libelle":"Vente SZ-1115","debit":0,"credit":418,"source":"vente"},{"date":"2026-07-24","libelle":"Vente SZ-1114","debit":0,"credit":158,"source":"vente"},{"date":"2026-08-06","libelle":"Vente SZ-1124","debit":0,"credit":99,"source":"vente"},{"date":"2026-08-08","libelle":"Vente SZ-1125","debit":0,"credit":278,"source":"vente"},{"date":"2026-08-09","libelle":"Vente SZ-1120","debit":0,"credit":179,"source":"vente"},{"date":"2026-08-11","libelle":"Vente SZ-1121","debit":0,"credit":129,"source":"vente"},{"date":"2026-08-12","libelle":"Vente SZ-1119","debit":0,"credit":168,"source":"vente"},{"date":"2026-08-17","libelle":"Vente SZ-1122","debit":0,"credit":378,"source":"vente"},{"date":"2026-08-19","libelle":"Vente SZ-1123","debit":0,"credit":129,"source":"vente"},{"date":"2026-08-24","libelle":"Vente SZ-1118","debit":0,"credit":397,"source":"vente"},{"date":"2026-09-09","libelle":"Vente SZ-1128","debit":0,"credit":247,"source":"vente"},{"date":"2026-09-12","libelle":"Vente SZ-1130","debit":0,"credit":418,"source":"vente"},{"date":"2026-09-15","libelle":"Vente SZ-1131","debit":0,"credit":407,"source":"vente"},{"date":"2026-09-23","libelle":"Vente SZ-1129","debit":0,"credit":99,"source":"vente"},{"date":"2026-09-24","libelle":"Vente SZ-1126","debit":0,"credit":517,"source":"vente"},{"date":"2026-09-26","libelle":"Vente SZ-1127","debit":0,"credit":89,"source":"vente"}]},{"code":"4010","nom":"Rabais accordés","type":"produit","ligne":null,"sensAttendu":"debit","debit":577.2,"credit":0,"solde":-577.2,"mouvements":[{"date":"2026-01-06","libelle":"Vente SZ-1071","debit":43.35,"credit":0,"source":"vente"},{"date":"2026-01-11","libelle":"Vente SZ-1073","debit":38.55,"credit":0,"source":"vente"},{"date":"2026-01-21","libelle":"Vente SZ-1074","debit":46.2,"credit":0,"source":"vente"},{"date":"2026-03-11","libelle":"Vente SZ-1084","debit":62.7,"credit":0,"source":"vente"},{"date":"2026-04-21","libelle":"Vente SZ-1093","debit":19.35,"credit":0,"source":"vente"},{"date":"2026-04-25","libelle":"Vente SZ-1090","debit":20.7,"credit":0,"source":"vente"},{"date":"2026-05-26","libelle":"Vente SZ-1099","debit":46.05,"credit":0,"source":"vente"},{"date":"2026-06-04","libelle":"Vente SZ-1109","debit":38.55,"credit":0,"source":"vente"},{"date":"2026-06-17","libelle":"Vente SZ-1108","debit":55.05,"credit":0,"source":"vente"},{"date":"2026-06-24","libelle":"Vente SZ-1104","debit":40.05,"credit":0,"source":"vente"},{"date":"2026-06-25","libelle":"Vente SZ-1105","debit":40.2,"credit":0,"source":"vente"},{"date":"2026-07-24","libelle":"Vente SZ-1114","debit":23.7,"credit":0,"source":"vente"},{"date":"2026-08-12","libelle":"Vente SZ-1119","debit":25.2,"credit":0,"source":"vente"},{"date":"2026-09-24","libelle":"Vente SZ-1126","debit":77.55,"credit":0,"source":"vente"}]},{"code":"4020","nom":"Retours et remboursements","type":"produit","ligne":null,"sensAttendu":"debit","debit":267,"credit":0,"solde":-267,"mouvements":[{"date":"2026-02-12","libelle":"Remboursement SZ-1072","debit":99,"credit":0,"source":"remboursement"},{"date":"2026-05-21","libelle":"Remboursement SZ-1080","debit":79,"credit":0,"source":"remboursement"},{"date":"2026-07-30","libelle":"Remboursement SZ-1111","debit":89,"credit":0,"source":"remboursement"}]},{"code":"4100","nom":"Revenus de livraison","type":"produit","ligne":null,"sensAttendu":"credit","debit":0,"credit":284.9,"solde":284.9,"mouvements":[{"date":"2026-01-16","libelle":"Vente SZ-1069","debit":0,"credit":12.95,"source":"vente"},{"date":"2026-02-22","libelle":"Vente SZ-1075","debit":0,"credit":12.95,"source":"vente"},{"date":"2026-03-06","libelle":"Vente SZ-1081","debit":0,"credit":12.95,"source":"vente"},{"date":"2026-03-14","libelle":"Vente SZ-1080","debit":0,"credit":12.95,"source":"vente"},{"date":"2026-04-21","libelle":"Vente SZ-1093","debit":0,"credit":12.95,"source":"vente"},{"date":"2026-04-23","libelle":"Vente SZ-1089","debit":0,"credit":12.95,"source":"vente"},{"date":"2026-04-25","libelle":"Vente SZ-1090","debit":0,"credit":12.95,"source":"vente"},{"date":"2026-04-27","libelle":"Vente SZ-1094","debit":0,"credit":12.95,"source":"vente"},{"date":"2026-05-10","libelle":"Vente SZ-1096","debit":0,"credit":12.95,"source":"vente"},{"date":"2026-05-11","libelle":"Vente SZ-1095","debit":0,"credit":12.95,"source":"vente"},{"date":"2026-05-16","libelle":"Vente SZ-1100","debit":0,"credit":12.95,"source":"vente"},{"date":"2026-06-22","libelle":"Vente SZ-1110","debit":0,"credit":12.95,"source":"vente"},{"date":"2026-07-03","libelle":"Vente SZ-1111","debit":0,"credit":12.95,"source":"vente"},{"date":"2026-07-06","libelle":"Vente SZ-1113","debit":0,"credit":12.95,"source":"vente"},{"date":"2026-07-08","libelle":"Vente SZ-1116","debit":0,"credit":12.95,"source":"vente"},{"date":"2026-07-24","libelle":"Vente SZ-1114","debit":0,"credit":12.95,"source":"vente"},{"date":"2026-08-06","libelle":"Vente SZ-1124","debit":0,"credit":12.95,"source":"vente"},{"date":"2026-08-11","libelle":"Vente SZ-1121","debit":0,"credit":12.95,"source":"vente"},{"date":"2026-08-12","libelle":"Vente SZ-1119","debit":0,"credit":12.95,"source":"vente"},{"date":"2026-08-19","libelle":"Vente SZ-1123","debit":0,"credit":12.95,"source":"vente"},{"date":"2026-09-23","libelle":"Vente SZ-1129","debit":0,"credit":12.95,"source":"vente"},{"date":"2026-09-26","libelle":"Vente SZ-1127","debit":0,"credit":12.95,"source":"vente"}]},{"code":"5000","nom":"Coût des marchandises vendues","type":"charge","ligne":null,"sensAttendu":"debit","debit":5541,"credit":94,"solde":5447,"mouvements":[{"date":"2026-01-06","libelle":"Coût des marchandises — SZ-1071","debit":112,"credit":0,"source":"cmv"},{"date":"2026-01-10","libelle":"Coût des marchandises — SZ-1070","debit":71,"credit":0,"source":"cmv"},{"date":"2026-01-11","libelle":"Coût des marchandises — SZ-1073","debit":90,"credit":0,"source":"cmv"},{"date":"2026-01-13","libelle":"Coût des marchandises — SZ-1072","debit":115,"credit":0,"source":"cmv"},{"date":"2026-01-16","libelle":"Coût des marchandises — SZ-1069","debit":31,"credit":0,"source":"cmv"},{"date":"2026-01-21","libelle":"Coût des marchandises — SZ-1074","debit":119,"credit":0,"source":"cmv"},{"date":"2026-02-01","libelle":"Coût des marchandises — SZ-1076","debit":148,"credit":0,"source":"cmv"},{"date":"2026-02-10","libelle":"Coût des marchandises — SZ-1078","debit":125,"credit":0,"source":"cmv"},{"date":"2026-02-12","libelle":"Retour au stock — SZ-1072","debit":0,"credit":36,"source":"cmv-retour"},{"date":"2026-02-20","libelle":"Coût des marchandises — SZ-1077","debit":71,"credit":0,"source":"cmv"},{"date":"2026-02-22","libelle":"Coût des marchandises — SZ-1075","debit":27,"credit":0,"source":"cmv"},{"date":"2026-02-26","libelle":"Coût des marchandises — SZ-1079","debit":107,"credit":0,"source":"cmv"},{"date":"2026-03-03","libelle":"Coût des marchandises — SZ-1083","debit":112,"credit":0,"source":"cmv"},{"date":"2026-03-06","libelle":"Coût des marchandises — SZ-1081","debit":31,"credit":0,"source":"cmv"},{"date":"2026-03-09","libelle":"Coût des marchandises — SZ-1082","debit":112,"credit":0,"source":"cmv"},{"date":"2026-03-11","libelle":"Coût des marchandises — SZ-1084","debit":160,"credit":0,"source":"cmv"},{"date":"2026-03-14","libelle":"Coût des marchandises — SZ-1080","debit":27,"credit":0,"source":"cmv"},{"date":"2026-03-14","libelle":"Coût des marchandises — SZ-1086","debit":71,"credit":0,"source":"cmv"},{"date":"2026-03-24","libelle":"Coût des marchandises — SZ-1085","debit":79,"credit":0,"source":"cmv"},{"date":"2026-04-06","libelle":"Coût des marchandises — SZ-1091","debit":111,"credit":0,"source":"cmv"},{"date":"2026-04-07","libelle":"Coût des marchandises — SZ-1087","debit":167,"credit":0,"source":"cmv"},{"date":"2026-04-21","libelle":"Coût des marchandises — SZ-1093","debit":48,"credit":0,"source":"cmv"},{"date":"2026-04-23","libelle":"Coût des marchandises — SZ-1089","debit":48,"credit":0,"source":"cmv"},{"date":"2026-04-25","libelle":"Coût des marchandises — SZ-1090","debit":36,"credit":0,"source":"cmv"},{"date":"2026-04-27","libelle":"Coût des marchandises — SZ-1094","debit":31,"credit":0,"source":"cmv"},{"date":"2026-05-06","libelle":"Coût des marchandises — SZ-1098","debit":112,"credit":0,"source":"cmv"},{"date":"2026-05-07","libelle":"Coût des marchandises — SZ-1102","debit":214,"credit":0,"source":"cmv"},{"date":"2026-05-10","libelle":"Coût des marchandises — SZ-1096","debit":31,"credit":0,"source":"cmv"},{"date":"2026-05-11","libelle":"Coût des marchandises — SZ-1095","debit":31,"credit":0,"source":"cmv"},{"date":"2026-05-16","libelle":"Coût des marchandises — SZ-1097","debit":112,"credit":0,"source":"cmv"},{"date":"2026-05-16","libelle":"Coût des marchandises — SZ-1100","debit":36,"credit":0,"source":"cmv"},{"date":"2026-05-21","libelle":"Retour au stock — SZ-1080","debit":0,"credit":27,"source":"cmv-retour"},{"date":"2026-05-22","libelle":"Coût des marchandises — SZ-1101","debit":214,"credit":0,"source":"cmv"},{"date":"2026-05-26","libelle":"Coût des marchandises — SZ-1099","debit":111,"credit":0,"source":"cmv"},{"date":"2026-05-26","libelle":"Coût des marchandises — SZ-1103","debit":79,"credit":0,"source":"cmv"},{"date":"2026-06-04","libelle":"Coût des marchandises — SZ-1109","debit":90,"credit":0,"source":"cmv"},{"date":"2026-06-11","libelle":"Coût des marchandises — SZ-1106","debit":138,"credit":0,"source":"cmv"},{"date":"2026-06-17","libelle":"Coût des marchandises — SZ-1107","debit":102,"credit":0,"source":"cmv"},{"date":"2026-06-17","libelle":"Coût des marchandises — SZ-1108","debit":138,"credit":0,"source":"cmv"},{"date":"2026-06-22","libelle":"Coût des marchandises — SZ-1110","debit":31,"credit":0,"source":"cmv"},{"date":"2026-06-24","libelle":"Coût des marchandises — SZ-1104","debit":84,"credit":0,"source":"cmv"},{"date":"2026-06-25","libelle":"Coût des marchandises — SZ-1105","debit":102,"credit":0,"source":"cmv"},{"date":"2026-07-03","libelle":"Coût des marchandises — SZ-1111","debit":31,"credit":0,"source":"cmv"},{"date":"2026-07-06","libelle":"Coût des marchandises — SZ-1113","debit":36,"credit":0,"source":"cmv"},{"date":"2026-07-06","libelle":"Coût des marchandises — SZ-1117","debit":260,"credit":0,"source":"cmv"},{"date":"2026-07-08","libelle":"Coût des marchandises — SZ-1116","debit":36,"credit":0,"source":"cmv"},{"date":"2026-07-23","libelle":"Coût des marchandises — SZ-1115","debit":160,"credit":0,"source":"cmv"},{"date":"2026-07-24","libelle":"Coût des marchandises — SZ-1114","debit":54,"credit":0,"source":"cmv"},{"date":"2026-07-30","libelle":"Retour au stock — SZ-1111","debit":0,"credit":31,"source":"cmv-retour"},{"date":"2026-08-06","libelle":"Coût des marchandises — SZ-1124","debit":36,"credit":0,"source":"cmv"},{"date":"2026-08-08","libelle":"Coût des marchandises — SZ-1125","debit":107,"credit":0,"source":"cmv"},{"date":"2026-08-09","libelle":"Coût des marchandises — SZ-1120","debit":71,"credit":0,"source":"cmv"},{"date":"2026-08-11","libelle":"Coût des marchandises — SZ-1121","debit":48,"credit":0,"source":"cmv"},{"date":"2026-08-12","libelle":"Coût des marchandises — SZ-1119","debit":58,"credit":0,"source":"cmv"},{"date":"2026-08-17","libelle":"Coût des marchandises — SZ-1122","debit":143,"credit":0,"source":"cmv"},{"date":"2026-08-19","libelle":"Coût des marchandises — SZ-1123","debit":48,"credit":0,"source":"cmv"},{"date":"2026-08-24","libelle":"Coût des marchandises — SZ-1118","debit":142,"credit":0,"source":"cmv"},{"date":"2026-09-09","libelle":"Coût des marchandises — SZ-1128","debit":75,"credit":0,"source":"cmv"},{"date":"2026-09-12","libelle":"Coût des marchandises — SZ-1130","debit":160,"credit":0,"source":"cmv"},{"date":"2026-09-15","libelle":"Coût des marchandises — SZ-1131","debit":139,"credit":0,"source":"cmv"},{"date":"2026-09-23","libelle":"Coût des marchandises — SZ-1129","debit":36,"credit":0,"source":"cmv"},{"date":"2026-09-24","libelle":"Coût des marchandises — SZ-1126","debit":196,"credit":0,"source":"cmv"},{"date":"2026-09-26","libelle":"Coût des marchandises — SZ-1127","debit":31,"credit":0,"source":"cmv"}]},{"code":"5900","nom":"Frais d’encaissement","type":"charge","ligne":null,"sensAttendu":"debit","debit":0,"credit":0,"solde":0,"mouvements":[]},{"code":"CH-pub","nom":"Publicité","type":"charge","ligne":"8521","sensAttendu":"debit","debit":1040,"credit":0,"solde":1040,"mouvements":[{"date":"2026-02-15","libelle":"Dépense — pub","debit":260,"credit":0,"source":"depense"},{"date":"2026-04-15","libelle":"Dépense — pub","debit":260,"credit":0,"source":"depense"},{"date":"2026-06-15","libelle":"Dépense — pub","debit":260,"credit":0,"source":"depense"},{"date":"2026-08-15","libelle":"Dépense — pub","debit":260,"credit":0,"source":"depense"}]},{"code":"CH-repas","nom":"Repas et représentation (50 %)","type":"charge","ligne":"8523","sensAttendu":"debit","debit":86.5,"credit":0,"solde":86.5,"mouvements":[{"date":"2026-06-17","libelle":"Dépense — repas","debit":86.5,"credit":0,"source":"depense"}]},{"code":"CH-assurance","nom":"Assurances","type":"charge","ligne":"8690","sensAttendu":"debit","debit":1260,"credit":0,"solde":1260,"mouvements":[{"date":"2026-02-14","libelle":"Dépense — assurance","debit":1260,"credit":0,"source":"depense"}]},{"code":"CH-interets","nom":"Intérêts et frais bancaires","type":"charge","ligne":"8710","sensAttendu":"debit","debit":63.45,"credit":0,"solde":63.45,"mouvements":[{"date":"2026-08-31","libelle":"Frais bancaires non saisis — août (relevé Desjardins)","debit":24.95,"credit":0,"source":"manuelle"},{"date":"2026-09-10","libelle":"Dépense — interets","debit":38.5,"credit":0,"source":"depense"}]},{"code":"CH-bureau","nom":"Fournitures et frais de bureau","type":"charge","ligne":"8811","sensAttendu":"debit","debit":73.2,"credit":0,"solde":73.2,"mouvements":[{"date":"2026-05-09","libelle":"Dépense — bureau","debit":73.2,"credit":0,"source":"depense"}]},{"code":"CH-honoraires","nom":"Honoraires professionnels","type":"charge","ligne":"8860","sensAttendu":"debit","debit":950,"credit":0,"solde":950,"mouvements":[{"date":"2026-04-10","libelle":"Dépense — honoraires","debit":950,"credit":0,"source":"depense"}]},{"code":"CH-gestion","nom":"Frais de gestion et administration","type":"charge","ligne":"8871","sensAttendu":"debit","debit":0,"credit":0,"solde":0,"mouvements":[]},{"code":"CH-loyer","nom":"Loyer","type":"charge","ligne":"8910","sensAttendu":"debit","debit":5400,"credit":0,"solde":5400,"mouvements":[{"date":"2026-01-01","libelle":"Dépense — loyer","debit":600,"credit":0,"source":"depense"},{"date":"2026-02-01","libelle":"Dépense — loyer","debit":600,"credit":0,"source":"depense"},{"date":"2026-03-01","libelle":"Dépense — loyer","debit":600,"credit":0,"source":"depense"},{"date":"2026-04-01","libelle":"Dépense — loyer","debit":600,"credit":0,"source":"depense"},{"date":"2026-05-01","libelle":"Dépense — loyer","debit":600,"credit":0,"source":"depense"},{"date":"2026-06-01","libelle":"Dépense — loyer","debit":600,"credit":0,"source":"depense"},{"date":"2026-07-01","libelle":"Dépense — loyer","debit":600,"credit":0,"source":"depense"},{"date":"2026-08-01","libelle":"Dépense — loyer","debit":600,"credit":0,"source":"depense"},{"date":"2026-09-01","libelle":"Dépense — loyer","debit":600,"credit":0,"source":"depense"}]},{"code":"CH-entretien","nom":"Entretien et réparations","type":"charge","ligne":"8960","sensAttendu":"debit","debit":0,"credit":0,"solde":0,"mouvements":[]},{"code":"CH-salaires","nom":"Salaires et avantages","type":"charge","ligne":"9060","sensAttendu":"debit","debit":0,"credit":0,"solde":0,"mouvements":[]},{"code":"CH-deplacement","nom":"Frais de déplacement","type":"charge","ligne":"9200","sensAttendu":"debit","debit":0,"credit":0,"solde":0,"mouvements":[]},{"code":"CH-telecom","nom":"Télécom, électricité (services)","type":"charge","ligne":"9220","sensAttendu":"debit","debit":558.9,"credit":0,"solde":558.9,"mouvements":[{"date":"2026-01-12","libelle":"Dépense — telecom","debit":62.1,"credit":0,"source":"depense"},{"date":"2026-02-12","libelle":"Dépense — telecom","debit":62.1,"credit":0,"source":"depense"},{"date":"2026-03-12","libelle":"Dépense — telecom","debit":62.1,"credit":0,"source":"depense"},{"date":"2026-04-12","libelle":"Dépense — telecom","debit":62.1,"credit":0,"source":"depense"},{"date":"2026-05-12","libelle":"Dépense — telecom","debit":62.1,"credit":0,"source":"depense"},{"date":"2026-06-12","libelle":"Dépense — telecom","debit":62.1,"credit":0,"source":"depense"},{"date":"2026-07-12","libelle":"Dépense — telecom","debit":62.1,"credit":0,"source":"depense"},{"date":"2026-08-12","libelle":"Dépense — telecom","debit":62.1,"credit":0,"source":"depense"},{"date":"2026-09-12","libelle":"Dépense — telecom","debit":62.1,"credit":0,"source":"depense"}]},{"code":"CH-livraison","nom":"Livraison, transport, messagerie","type":"charge","ligne":"9275","sensAttendu":"debit","debit":560.25,"credit":0,"solde":560.25,"mouvements":[{"date":"2026-01-08","libelle":"Dépense — livraison","debit":186.75,"credit":0,"source":"depense"},{"date":"2026-04-08","libelle":"Dépense — livraison","debit":186.75,"credit":0,"source":"depense"},{"date":"2026-07-08","libelle":"Dépense — livraison","debit":186.75,"credit":0,"source":"depense"}]},{"code":"CH-vehicule","nom":"Frais de véhicule à moteur","type":"charge","ligne":"9281","sensAttendu":"debit","debit":0,"credit":0,"solde":0,"mouvements":[]},{"code":"CH-emballage","nom":"Emballage et fournitures d'expédition","type":"charge","ligne":"8810","sensAttendu":"debit","debit":426.9,"credit":0,"solde":426.9,"mouvements":[{"date":"2026-02-20","libelle":"Dépense — emballage","debit":142.3,"credit":0,"source":"depense"},{"date":"2026-05-20","libelle":"Dépense — emballage","debit":142.3,"credit":0,"source":"depense"},{"date":"2026-08-20","libelle":"Dépense — emballage","debit":142.3,"credit":0,"source":"depense"}]},{"code":"CH-web","nom":"Site web, logiciels (SaaS)","type":"charge","ligne":"9270","sensAttendu":"debit","debit":351,"credit":0,"solde":351,"mouvements":[{"date":"2026-01-05","libelle":"Dépense — web","debit":39,"credit":0,"source":"depense"},{"date":"2026-02-05","libelle":"Dépense — web","debit":39,"credit":0,"source":"depense"},{"date":"2026-03-05","libelle":"Dépense — web","debit":39,"credit":0,"source":"depense"},{"date":"2026-04-05","libelle":"Dépense — web","debit":39,"credit":0,"source":"depense"},{"date":"2026-05-05","libelle":"Dépense — web","debit":39,"credit":0,"source":"depense"},{"date":"2026-06-05","libelle":"Dépense — web","debit":39,"credit":0,"source":"depense"},{"date":"2026-07-05","libelle":"Dépense — web","debit":39,"credit":0,"source":"depense"},{"date":"2026-08-05","libelle":"Dépense — web","debit":39,"credit":0,"source":"depense"},{"date":"2026-09-05","libelle":"Dépense — web","debit":39,"credit":0,"source":"depense"}]},{"code":"CH-autre","nom":"Autres dépenses","type":"charge","ligne":"9270","sensAttendu":"debit","debit":0,"credit":0,"solde":0,"mouvements":[]}],"balance":{"lignes":[{"code":"1000","nom":"Encaisse","type":"actif","debit":22111.49,"credit":19670.58,"solde":2440.91},{"code":"1200","nom":"Stock de marchandises","type":"actif","debit":5294,"credit":5541,"solde":-247},{"code":"1300","nom":"TPS et TVQ à recevoir (CTI/RTI)","type":"actif","debit":2193.39,"credit":0,"solde":2193.39},{"code":"2300","nom":"TPS à remettre","type":"passif","debit":13.35,"credit":744.18,"solde":730.83},{"code":"2310","nom":"TVQ à remettre","type":"passif","debit":26.64,"credit":1484.61,"solde":1457.97},{"code":"3100","nom":"Apports du propriétaire","type":"capitaux","debit":0,"credit":5000,"solde":5000},{"code":"3200","nom":"Retraits du propriétaire","type":"capitaux","debit":1200,"credit":0,"solde":-1200},{"code":"4000","nom":"Ventes de marchandises","type":"produit","debit":0,"credit":15175,"solde":15175},{"code":"4010","nom":"Rabais accordés","type":"produit","debit":577.2,"credit":0,"solde":-577.2},{"code":"4020","nom":"Retours et remboursements","type":"produit","debit":267,"credit":0,"solde":-267},{"code":"4100","nom":"Revenus de livraison","type":"produit","debit":0,"credit":284.9,"solde":284.9},{"code":"5000","nom":"Coût des marchandises vendues","type":"charge","debit":5541,"credit":94,"solde":5447},{"code":"CH-pub","nom":"Publicité","type":"charge","debit":1040,"credit":0,"solde":1040},{"code":"CH-repas","nom":"Repas et représentation (50 %)","type":"charge","debit":86.5,"credit":0,"solde":86.5},{"code":"CH-assurance","nom":"Assurances","type":"charge","debit":1260,"credit":0,"solde":1260},{"code":"CH-interets","nom":"Intérêts et frais bancaires","type":"charge","debit":63.45,"credit":0,"solde":63.45},{"code":"CH-bureau","nom":"Fournitures et frais de bureau","type":"charge","debit":73.2,"credit":0,"solde":73.2},{"code":"CH-honoraires","nom":"Honoraires professionnels","type":"charge","debit":950,"credit":0,"solde":950},{"code":"CH-loyer","nom":"Loyer","type":"charge","debit":5400,"credit":0,"solde":5400},{"code":"CH-telecom","nom":"Télécom, électricité (services)","type":"charge","debit":558.9,"credit":0,"solde":558.9},{"code":"CH-livraison","nom":"Livraison, transport, messagerie","type":"charge","debit":560.25,"credit":0,"solde":560.25},{"code":"CH-emballage","nom":"Emballage et fournitures d'expédition","type":"charge","debit":426.9,"credit":0,"solde":426.9},{"code":"CH-web","nom":"Site web, logiciels (SaaS)","type":"charge","debit":351,"credit":0,"solde":351}],"totalDebit":47994.27,"totalCredit":47994.27,"ecart":0,"equilibree":true},"bilan":{"actif":[{"code":"1000","nom":"Encaisse","solde":2440.91},{"code":"1200","nom":"Stock de marchandises","solde":-247},{"code":"1300","nom":"TPS et TVQ à recevoir (CTI/RTI)","solde":2193.39}],"passif":[{"code":"2300","nom":"TPS à remettre","solde":730.83},{"code":"2310","nom":"TVQ à remettre","solde":1457.97}],"capitaux":[{"code":"3100","nom":"Apports du propriétaire","solde":5000},{"code":"3200","nom":"Retraits du propriétaire","solde":-1200}],"resultatExercice":-1601.5,"totalActif":4387.3,"totalPassif":2188.8,"totalCapitaux":2198.5,"ecart":0,"equilibre":true,"sansOuverture":true,"encaisseNegative":false,"encaisse":2440.91},"horsPlan":[],"resultat":{"produits":14615.7,"charges":16217.2,"resultatNet":-1601.5},"rapprochement":{"resultatDuLivre":-1601.5,"resultatDeCompta":-1576.55,"effetManuel":-24.95,"attendu":-1601.5,"ecart":0,"concorde":true},"ecartsTotal":[],"refus":[],"avertissements":[{"code":"cout-inconnu","nombre":11,"produits":["Foulard imprimé"]},{"code":"frais-inconnus","annee":2026},{"code":"sans-solde-ouverture","encaisse":2440.91,"encaisseNegative":false}],"base":"exercice-date-de-commande-et-de-depense","anneesDisponibles":[2026,2025],"peutEcrire":true,"igrf":{"bilan":[{"code":"1001","nom":"Encaisse","nomEn":"Cash","montant":2440.91,"total":false,"comptes":["1000 Encaisse"]},{"code":"1066","nom":"Taxes à recevoir (CTI/RTI)","nomEn":"Taxes receivable","montant":2193.39,"total":false,"comptes":["1300 TPS et TVQ à recevoir (CTI/RTI)"]},{"code":"1121","nom":"Stock de marchandises destinées à la revente","nomEn":"Inventory of goods for sale","montant":-247,"total":false,"comptes":["1200 Stock de marchandises"]},{"code":"2599","nom":"Total de l’actif","nomEn":"Total assets","montant":4387.3,"total":true,"comptes":[]},{"code":"2680","nom":"Taxes à payer (TPS/TVQ)","nomEn":"Taxes payable","montant":2188.8,"total":false,"comptes":["2300 TPS à remettre","2310 TVQ à remettre"]},{"code":"3499","nom":"Total du passif","nomEn":"Total liabilities","montant":2188.8,"total":true,"comptes":[]},{"code":"3552","nom":"Bénéfice net (perte) du propriétaire","nomEn":"General partners' net income (loss)","montant":-1601.5,"total":false,"comptes":[]},{"code":"3553","nom":"Retraits du propriétaire","nomEn":"General partners' drawings","montant":-1200,"total":false,"comptes":["3200 Retraits du propriétaire"]},{"code":"3554","nom":"Apports du propriétaire","nomEn":"General partners' contributions during the fiscal period","montant":5000,"total":false,"comptes":["3100 Apports du propriétaire"]},{"code":"3560","nom":"Capital du propriétaire — fin","nomEn":"General partners' capital ending balance","montant":2198.5,"total":true,"comptes":[]},{"code":"3575","nom":"Total du capital","nomEn":"Total partners' capital","montant":2198.5,"total":true,"comptes":[]},{"code":"3585","nom":"Total du passif et du capital","nomEn":"Total liabilities and partners' capital","montant":4387.3,"total":true,"comptes":[]}],"resultats":[{"code":"8000","nom":"Ventes nettes de biens et de services","nomEn":"Trade sales of goods and services","montant":14615.7,"total":false,"comptes":["4000 Ventes de marchandises","4010 Rabais accordés","4020 Retours et remboursements","4100 Revenus de livraison"]},{"code":"8089","nom":"Total des ventes de biens et de services","nomEn":"Total sales of goods and services","montant":14615.7,"total":true,"comptes":[]},{"code":"8299","nom":"Total des revenus","nomEn":"Total revenue","montant":14615.7,"total":true,"comptes":[]},{"code":"8518","nom":"Coût des ventes","nomEn":"Cost of sales","montant":5447,"total":false,"comptes":["5000 Coût des marchandises vendues"]},{"code":"8519","nom":"Bénéfice brut (perte brute)","nomEn":"Gross profit/loss","montant":9168.7,"total":true,"comptes":[]},{"code":"8521","nom":"Publicité","nomEn":"Advertising","montant":1040,"total":false,"comptes":["CH-pub Publicité"]},{"code":"8523","nom":"Repas et frais de représentation","nomEn":"Meals and entertainment","montant":86.5,"total":false,"comptes":["CH-repas Repas et représentation (50 %)"]},{"code":"8690","nom":"Assurances","nomEn":"Insurance","montant":1260,"total":false,"comptes":["CH-assurance Assurances"]},{"code":"8710","nom":"Intérêts et frais bancaires","nomEn":"Interest and bank charges","montant":63.45,"total":false,"comptes":["CH-interets Intérêts et frais bancaires"]},{"code":"8810","nom":"Frais de bureau","nomEn":"Office expenses","montant":73.2,"total":false,"comptes":["CH-bureau Fournitures et frais de bureau"]},{"code":"8811","nom":"Papeterie et fournitures","nomEn":"Office stationery and supplies","montant":426.9,"total":false,"comptes":["CH-emballage Emballage et fournitures d'expédition"]},{"code":"8860","nom":"Honoraires professionnels","nomEn":"Professional fees","montant":950,"total":false,"comptes":["CH-honoraires Honoraires professionnels"]},{"code":"8910","nom":"Loyer","nomEn":"Rental","montant":5400,"total":false,"comptes":["CH-loyer Loyer"]},{"code":"9220","nom":"Services publics","nomEn":"Utilities","montant":558.9,"total":false,"comptes":["CH-telecom Télécom, électricité (services)"]},{"code":"9270","nom":"Autres charges","nomEn":"Other expenses","montant":351,"total":false,"comptes":["CH-web Site web, logiciels (SaaS)"]},{"code":"9275","nom":"Livraison, transport et messagerie","nomEn":"Delivery, shipping and postage","montant":560.25,"total":false,"comptes":["CH-livraison Livraison, transport, messagerie"]},{"code":"9367","nom":"Total des charges d’exploitation","nomEn":"Total operating expenses","montant":10770.2,"total":true,"comptes":[]},{"code":"9368","nom":"Total des dépenses","nomEn":"Total expenses","montant":16217.2,"total":true,"comptes":[]},{"code":"9999","nom":"Bénéfice net (perte nette) après impôts","nomEn":"Net income/loss after taxes and extraordinary items","montant":-1601.5,"total":true,"comptes":[]}],"controles":{"resultat":{"igrf":-1601.5,"livre":-1601.5,"concorde":true},"bilan":{"actif":4387.3,"passifEtCapital":4387.3,"concorde":true}},"aReclasser":[],"nonClasses":[],"ok":true,"csv":"﻿\"Section\",\"Code IGRF / GIFI code\",\"Libellé\",\"Description\",\"Montant / Amount\",\"Comptes du livre / Ledger accounts\"\r\n\"Bilan / Balance sheet\",\"1001\",\"Encaisse\",\"Cash\",\"2440.91\",\"1000 Encaisse\"\r\n\"Bilan / Balance sheet\",\"1066\",\"Taxes à recevoir (CTI/RTI)\",\"Taxes receivable\",\"2193.39\",\"1300 TPS et TVQ à recevoir (CTI/RTI)\"\r\n\"Bilan / Balance sheet\",\"1121\",\"Stock de marchandises destinées à la revente\",\"Inventory of goods for sale\",\"-247.00\",\"1200 Stock de marchandises\"\r\n\"Bilan / Balance sheet\",\"2599\",\"Total de l’actif\",\"Total assets\",\"4387.30\",\"\"\r\n\"Bilan / Balance sheet\",\"2680\",\"Taxes à payer (TPS/TVQ)\",\"Taxes payable\",\"2188.80\",\"2300 TPS à remettre | 2310 TVQ à remettre\"\r\n\"Bilan / Balance sheet\",\"3499\",\"Total du passif\",\"Total liabilities\",\"2188.80\",\"\"\r\n\"Bilan / Balance sheet\",\"3552\",\"Bénéfice net (perte) du propriétaire\",\"General partners' net income (loss)\",\"-1601.50\",\"\"\r\n\"Bilan / Balance sheet\",\"3553\",\"Retraits du propriétaire\",\"General partners' drawings\",\"-1200.00\",\"3200 Retraits du propriétaire\"\r\n\"Bilan / Balance sheet\",\"3554\",\"Apports du propriétaire\",\"General partners' contributions during the fiscal period\",\"5000.00\",\"3100 Apports du propriétaire\"\r\n\"Bilan / Balance sheet\",\"3560\",\"Capital du propriétaire — fin\",\"General partners' capital ending balance\",\"2198.50\",\"\"\r\n\"Bilan / Balance sheet\",\"3575\",\"Total du capital\",\"Total partners' capital\",\"2198.50\",\"\"\r\n\"Bilan / Balance sheet\",\"3585\",\"Total du passif et du capital\",\"Total liabilities and partners' capital\",\"4387.30\",\"\"\r\n\"Résultats / Income statement\",\"8000\",\"Ventes nettes de biens et de services\",\"Trade sales of goods and services\",\"14615.70\",\"4000 Ventes de marchandises | 4010 Rabais accordés | 4020 Retours et remboursements | 4100 Revenus de livraison\"\r\n\"Résultats / Income statement\",\"8089\",\"Total des ventes de biens et de services\",\"Total sales of goods and services\",\"14615.70\",\"\"\r\n\"Résultats / Income statement\",\"8299\",\"Total des revenus\",\"Total revenue\",\"14615.70\",\"\"\r\n\"Résultats / Income statement\",\"8518\",\"Coût des ventes\",\"Cost of sales\",\"5447.00\",\"5000 Coût des marchandises vendues\"\r\n\"Résultats / Income statement\",\"8519\",\"Bénéfice brut (perte brute)\",\"Gross profit/loss\",\"9168.70\",\"\"\r\n\"Résultats / Income statement\",\"8521\",\"Publicité\",\"Advertising\",\"1040.00\",\"CH-pub Publicité\"\r\n\"Résultats / Income statement\",\"8523\",\"Repas et frais de représentation\",\"Meals and entertainment\",\"86.50\",\"CH-repas Repas et représentation (50 %)\"\r\n\"Résultats / Income statement\",\"8690\",\"Assurances\",\"Insurance\",\"1260.00\",\"CH-assurance Assurances\"\r\n\"Résultats / Income statement\",\"8710\",\"Intérêts et frais bancaires\",\"Interest and bank charges\",\"63.45\",\"CH-interets Intérêts et frais bancaires\"\r\n\"Résultats / Income statement\",\"8810\",\"Frais de bureau\",\"Office expenses\",\"73.20\",\"CH-bureau Fournitures et frais de bureau\"\r\n\"Résultats / Income statement\",\"8811\",\"Papeterie et fournitures\",\"Office stationery and supplies\",\"426.90\",\"CH-emballage Emballage et fournitures d'expédition\"\r\n\"Résultats / Income statement\",\"8860\",\"Honoraires professionnels\",\"Professional fees\",\"950.00\",\"CH-honoraires Honoraires professionnels\"\r\n\"Résultats / Income statement\",\"8910\",\"Loyer\",\"Rental\",\"5400.00\",\"CH-loyer Loyer\"\r\n\"Résultats / Income statement\",\"9220\",\"Services publics\",\"Utilities\",\"558.90\",\"CH-telecom Télécom, électricité (services)\"\r\n\"Résultats / Income statement\",\"9270\",\"Autres charges\",\"Other expenses\",\"351.00\",\"CH-web Site web, logiciels (SaaS)\"\r\n\"Résultats / Income statement\",\"9275\",\"Livraison, transport et messagerie\",\"Delivery, shipping and postage\",\"560.25\",\"CH-livraison Livraison, transport, messagerie\"\r\n\"Résultats / Income statement\",\"9367\",\"Total des charges d’exploitation\",\"Total operating expenses\",\"10770.20\",\"\"\r\n\"Résultats / Income statement\",\"9368\",\"Total des dépenses\",\"Total expenses\",\"16217.20\",\"\"\r\n\"Résultats / Income statement\",\"9999\",\"Bénéfice net (perte nette) après impôts\",\"Net income/loss after taxes and extraordinary items\",\"-1601.50\",\"\"\r\n","importTxt":"1001,2440.91\r\n1066,2193.39\r\n1121,-247.00\r\n2599,4387.30\r\n2680,2188.80\r\n3499,2188.80\r\n3552,-1601.50\r\n3553,-1200.00\r\n3554,5000.00\r\n3560,2198.50\r\n3575,2198.50\r\n3585,4387.30\r\n8000,14615.70\r\n8089,14615.70\r\n8299,14615.70\r\n8518,5447.00\r\n8519,9168.70\r\n8521,1040.00\r\n8523,86.50\r\n8690,1260.00\r\n8710,63.45\r\n8810,73.20\r\n8811,426.90\r\n8860,950.00\r\n8910,5400.00\r\n9220,558.90\r\n9270,351.00\r\n9275,560.25\r\n9367,10770.20\r\n9368,16217.20\r\n9999,-1601.50\r\n","nomCsv":"igrf-2026.csv","nomImport":"igrf-2026-import.txt"}};
    var rep = { 'compta:livreDonnees': L2026, identite: IDENTITE,
      'compta:ecritureAjouter': { ok: true, id: 'ec_mh7g8h' },
      'compta:ecritureSupprimer': { ok: true },
      'compta:livreDocument': { ok: true, annee: 2026 } };
    var cas = function(nom, id){ return { nom: nom, id: id, reponses: rep }; };
    return [
      cas('livre journal 2026', ''),
      cas('livre grand livre 2026', 'grandlivre'),
      cas('livre balance 2026', 'balance'),
      cas('livre bilan 2026', 'bilan'),
      cas('livre écritures manuelles 2026', 'ecritures'),
      cas('livre IGRF 2026', 'igrf'),
    ];
  })(),

  // ── VÉHICULES ET DÉPLACEMENTS (2026-10-02) ─────────────────────────────────
  // ⚠ LES FORMES SONT CELLES DE `vehiculesDonnees` (assets/js/pont.js) et des
  // cœurs de assets/js/vehicules.js ; les types de frais et les raisons sont
  // recopiés mot pour mot de vehicules.js (TYPES, RAISONS) — src/vocabulaire-site.js
  // les traduit à l'affichage.
  // ⚠ CHAQUE ONGLET A SON CAS : le garde-fou ne simule aucun clic, et un onglet
  // jamais dessiné par un jeu d'essai peut mourir en silence (leçon de #116).
  // Les deux ÉTATS qui ne s'atteignent qu'au clic (la boîte du véhicule, un
  // déplacement ouvert en modification) ont leur ouverture directe.
  // Le calendrier (2026-11-18) : un mois chargé — une journée PLEINE (le « + k » de la case et du panneau),
  // les trois tons, les quatre sortes. Les titres sont des données.
  // La page Réglages (2026-11-18) : le menu Configuration tel que la coquille le met en page (reglagesPage) —
  // les libellés RÉELS (les plus longs : « Statistiques (Google Analytics) », « Clé et plafond de dépense IA »).
  // (2026-12-27) Le VRAI menu de l’administrateur général, passé par le vrai regroupement (jeu-reglages.js).
  'reglages.js': { __reglagesPage: require('./jeu-reglages').page('superadmin', [], 'fr') },
  /* (2026-11-23) La boîte de style : une saison avec trois abonnées (à composer, proposée, validée en grâce). */
  // (2026-11-28) Grandes occasions : le Vendredi fou en cours (préparé, 2 pièces), Noël préparé par catégorie, les autres neuves.
  'grandes-occasions.js': (function(){
    var off = { noel: { paliers: { on: true, p2: 10, p3: 15, p4: 20 }, livraison: { on: true, code: 'NOELLIVRAISON', jusqua: '12-18' } },
      apres: { demarque: { on: true, p1: 30, p2: 40, p3: 60 } }, valentin: { ensemble: { on: true, pct: 20, pieces: [] } },
      paques: { troisieme: { on: true, pct: 50 } }, fete: { quebec: { on: true, pct: 24 }, livraison: { on: true, code: 'LIVRAISONQC' } },
      halloween: { frisson: { on: true, code: 'FRISSON', pct: 15 } }, black: { selection: { on: true, pct: 50, bonus: false, bonusPct: 10, bonusQte: 3 } },
      cyber: { pieces: { on: true, pct: 50, pcts: { p2: 75 } }, livraison: { on: true, code: 'CYBERLIVRAISON' } } };
    var dates = { noel: ['2026-12-01', '2026-12-24'], apres: ['2026-12-26', '2027-01-02'], valentin: ['2027-02-07', '2027-02-14'], paques: ['2027-03-22', '2027-03-29'],
      fete: ['2027-06-20', '2027-06-24'], halloween: ['2027-10-24', '2027-10-31'], black: ['2026-11-25', '2026-11-29'], cyber: ['2026-11-30', '2026-11-30'] };
    var occs = ['noel', 'apres', 'valentin', 'paques', 'fete', 'halloween', 'black', 'cyber'].map(function(id){
      var conf = id === 'black' || id === 'noel';
      return { id: id, configuree: conf, coupee: false, du: dates[id][0], au: dates[id][1], enCours: id === 'black',
        cfg: { produits: id === 'black' ? ['p1', 'p2'] : [], categories: id === 'noel' ? ['robes'] : [], offres: off[id] },
        pieces: id === 'black' ? ['p1', 'p2'] : id === 'noel' ? ['p1', 'p4'] : [], notes: id === 'valentin' ? [{ cle: 'ensemble', motif: 'pieces' }] : [],
        conflits: id === 'halloween' ? ['FRISSON'] : [], changements: id === 'noel' ? 2 : 0, offresActives: id === 'black' ? 1 : 0,
        bilanDu: id === 'halloween' ? '2026-10-24' : '', bilanAu: id === 'halloween' ? '2026-10-31' : '' };
    });
    var prods = { p1: { id: 'p1', nom: 'Robe portefeuille en satin', cat: 'robes', prix: 129, sku: 'RB-001', actif: true },
      p2: { id: 'p2', nom: 'Blouse de soie ivoire', cat: 'hauts', prix: 89, sku: 'HT-014', actif: true },
      p3: { id: 'p3', nom: 'Collier de perles', cat: 'accessoires', prix: 45, sku: 'AC-003', actif: true },
      p4: { id: 'p4', nom: 'Robe de soirée velours', cat: 'robes', prix: 189, sku: 'RB-022', actif: true } };
    var D = { ok: true, aujourdhui: '2026-11-28', annee: 2026, active: 'black', prochaine: 'black', occasions: occs,
      categories: [{ cle: 'robes', nom: 'Robes', n: 2 }, { cle: 'hauts', nom: 'Hauts et blouses', n: 1 }, { cle: 'accessoires', nom: 'Accessoires', n: 1 }],
      produits: prods, peutModifier: true, peutAnnoncer: true };
    return { 'grandesoccasions:donnees': D, 'grandesoccasions:ecrire': Object.assign({ ecrit: true, id: 'black', ecrits: 1, retires: 0, refus: 0 }, D),
      'grandesoccasions:chercher': { ok: true, total: 4, produits: [prods.p1, prods.p2, prods.p3, prods.p4] },
      'grandesoccasions:rapport': { ok: true, id: 'black', enCours: true, du: '2026-11-25', au: '2026-11-29', commandes: 14, unites: 19, ventes: 1874.5,
        offres: [{ nom: 'Vendredi fou 2026 · −50 %', commandes: 12, montant: 812.25 }, { nom: 'FRISSON', code: true, commandes: 2, montant: 31.8 }],
        top: [{ id: 'p1', nom: 'Robe portefeuille en satin', unites: 9, ventes: 1161 }, { id: 'p2', nom: 'Blouse de soie ivoire', unites: 10, ventes: 713.5 }] },
      'grandesoccasions:annoncer': { ok: true, id: 'camp_1', nom: 'Vendredi fou 2026 · annonce' } };
  })(),
  // (2026-11-28) Thèmes d'occasion : le Vendredi fou en vitrine, Halloween coupée, Noël décalé, le droit d ecrire.
  'occasions.js': (function(){
    var L = [['noel','2026-12-01','2026-12-24','2026-12-05','2026-12-24',false,true],['apres','2026-12-26','2027-01-02','2026-12-26','2027-01-02',false,false],
      ['valentin','2026-02-07','2026-02-14','2026-02-07','2026-02-14',false,false],['paques','2026-03-30','2026-04-06','2026-03-30','2026-04-06',false,false],
      ['fete','2026-06-20','2026-06-24','2026-06-20','2026-06-24',false,false],['halloween','2026-10-24','2026-10-31','2026-10-24','2026-10-31',true,false],
      ['black','2026-11-25','2026-11-29','2026-11-25','2026-11-29',false,false],['cyber','2026-11-30','2026-11-30','2026-11-30','2026-11-30',false,false]]
      .map(function(x){ return { id: x[0], defDu: x[1], defAu: x[2], du: x[3], au: x[4], coupee: x[5], decalee: x[6] }; });
    var D = { ok: true, annee: 2026, aujourdhui: '2026-11-28', active: 'black', activeDu: '2026-11-25', activeAu: '2026-11-29', liste: L,
      cfg: { coupees: ['halloween'], decalages: { noel: { du: '12-05', au: '12-24' } } }, peutModifier: true };
    return { 'occasions:donnees': D, 'occasions:ecrire': Object.assign({ ecrit: true }, D) };
  })(),
  // (2026-11-28) Images de la boutique : une collection avec deux images remplacees, le droit d ecrire.
  'images-boutique.js': { 'imagesboutique:donnees': { ok: true, collection: '2026', site: 'https://www.sandriza.com', peutModifier: true,
      images: { 'assets/img/pages/cat-robes-a-2x.webp': 'https://cdn.exemple/boutique/robes-a.webp', 'assets/img/pages/livraison-2400.webp': 'https://cdn.exemple/boutique/livraison.webp' } },
    'imagesboutique:remplacer': { ok: true, url: 'https://cdn.exemple/boutique/neuve.webp' }, 'imagesboutique:retablir': { ok: true }, 'imagesboutique:apercu': { ok: true, image: 'https://cdn.exemple/boutique/apercu.jpg', cout: 0.06 },
    'imagesboutique:collection': { ok: true, etat: 'revue', phase: 'revue', annee: '2027', depense: 3.3, erreur: '', ecrite: '', prixImage: 0.06, prixVideo: 0.42,
      taches: [{ id: 's-hiver-1', titre: 'Hiver · plan 1', groupe: 'saisons', saison: 'hiver', plan: 1, format: '16:9', etat: 'faite', url: 'https://cdn.exemple/boutique/h1.webp', erreur: '', video: { etat: 'attente', url: '', erreur: '' } },
        { id: 'p-livraison', titre: 'Livraison', groupe: 'pages', saison: '', plan: 1, format: '16:9', etat: 'echec', url: '', erreur: 'refus', video: null }] },
    'imagesboutique:lancer': { ok: true, etat: 'images', taches: [] }, 'imagesboutique:refaire': { ok: true, etat: 'images', taches: [] },
    'imagesboutique:pause': { ok: true, etat: 'pause', taches: [] }, 'imagesboutique:animer': { ok: true, etat: 'videos', taches: [] },
    'imagesboutique:ecrire': { ok: true, images: 39, saisons: 4 }, 'imagesboutique:revenir': { ok: true, collection: '2026' }, 'imagesboutique:oublier': { ok: true, etat: 'aucune' } },
  'boite.js': (function(){
    var B = [
      { aboId: 'bs_aaaaaaaaaaaaaaaaaaaa', userId: 'u1', envoi: '2027-03-15', statut: 'proposee', nom: 'Marie Tremblay', email: 'marie@exemple.ca', palier: 'classique', palierNom: 'Classique',
        formule: 'saison', valeurVisee: 160, prixSaison: 99, valeur: 166.49, graceJusqu: '', orderNumber: '', erreur: '', source: 'ia', raison: 'Une tenue de printemps douce : la chemise verte et la jupe prune se répondent, le foulard caramel les relie — dans les tons qu’elle achète déjà.', surprise: { type: 'rabais', texte: '15 % — SURPRISE-7K2Q' },
        articles: [ { productId: 'p1', nom: 'Chemise Walla', taille: 'M', couleur: 'vert', cle: 'M-vert', prix: 67.5, image: '' },
                    { productId: 'p2', nom: 'Jupe plissée', taille: 'M', couleur: 'prune', cle: 'M-prune', prix: 59, image: '' },
                    { productId: 'p3', nom: 'Foulard de soie', taille: 'U', couleur: 'caramel', cle: 'U-caramel', prix: 39.99, image: '' } ] },
      { aboId: 'bs_bbbbbbbbbbbbbbbbbbbb', userId: 'u2', envoi: '2027-03-15', statut: 'a_composer', nom: 'Julie Gagnon', email: 'julie@exemple.ca', palier: 'prestige', palierNom: 'Prestige',
        formule: 'annuel', valeurVisee: 260, prixSaison: 149, valeur: 0, graceJusqu: '', orderNumber: '', erreur: '', surprise: null, articles: [] },
      { aboId: 'bs_cccccccccccccccccccc', userId: 'u3', envoi: '2027-03-15', statut: 'proposee', nom: 'Sophie Lavoie', email: 'sophie@exemple.ca', palier: 'decouverte', palierNom: 'Découverte',
        formule: 'annuel', valeurVisee: 90, prixSaison: 59, valeur: 95, graceJusqu: '2027-03-10', orderNumber: '', erreur: '', surprise: null,
        articles: [ { productId: 'p4', nom: 'Haut côtelé', taille: 'L', couleur: 'noir', cle: 'L-noir', prix: 55, image: '' }, { productId: 'p5', nom: 'Bandeau', taille: 'U', couleur: 'or', cle: 'U-or', prix: 40, image: '' } ] } ];
    return { 'boite:saison': { ok: true, envoi: '2027-03-15', envois: ['2026-12-15', '2027-03-15', '2027-06-15', '2027-09-15'],
        compteurs: { abonnees: 3, aValider: 3, validees: 0, prelevees: 0, aPrelever: 0, annuelles: 0 }, boites: B },
      'boite:reglages': { ok: true, reglages: { actif: false, paliers: [ { id: 'decouverte', nom: 'Découverte', prixSaison: 59, prixAnnuel: 169, morceaux: '2 morceaux', valeurVisee: 90 },
        { id: 'classique', nom: 'Classique', prixSaison: 99, prixAnnuel: 289, morceaux: '3 à 4 morceaux', valeurVisee: 160, vedette: true },
        { id: 'prestige', nom: 'Prestige', prixSaison: 149, prixAnnuel: 429, morceaux: '5 morceaux', valeurVisee: 260 } ] } },
      'boite:produits': { ok: true, produits: [] }, 'boite:proposer': { ok: true, boite: B[1] }, 'boite:composer': { ok: true, boite: B[0] },
      'boite:valider': { ok: true, boite: B[0] }, 'boite:devalider': { ok: true, boite: B[0] }, 'boite:prelever': { ok: true, resultats: [] },
      'boite:reglagesEcrire': { ok: true, reglages: {} } };
  })(),
  'calendrier.js': { 'calendrier:mois': { ok: true, annee: 2026, mois: 11, aujourdhui: '2026-11-18', evenements: [
    { date: '2026-11-03', sorte: 'fiscal', titre: 'Acompte provisionnel TPS/TVQ', sous: '', ton: 'r', ouvrir: 'rappels' },
    { date: '2026-11-12', sorte: 'ramassage', titre: 'Postes Canada', colis: 3, ton: 'n', ouvrir: 'ramassages' },
    { date: '2026-11-18', sorte: 'rappel', titre: 'Saisir les dépenses de la semaine', sous: 'Reçus du mardi', ton: 'a', ouvrir: 'rappels' },
    { date: '2026-11-18', sorte: 'ramassage', titre: 'FedEx', colis: 1, ton: 'a', ouvrir: 'ramassages' },
    { date: '2026-11-18', sorte: 'precommande', titre: 'Manteau d’hiver Aurore', ton: 'a', ouvrir: 'produits' },
    { date: '2026-11-18', sorte: 'precommande', titre: 'Robe Élégance mi-longue', ton: 'a', ouvrir: 'produits' },
    { date: '2026-11-18', sorte: 'rappel', titre: 'Relancer le fournisseur Atelier Rivière', sous: '', ton: 'a', ouvrir: 'rappels' },
    { date: '2026-11-18', sorte: 'rappel', titre: 'Vérifier le stock des foulards', sous: '', ton: 'a', ouvrir: 'rappels' },
    { date: '2026-11-21', sorte: 'precommande', titre: 'Jupe plissée Camélia', ton: 'a', ouvrir: 'produits' },
    { date: '2026-11-30', sorte: 'fiscal', titre: 'Déclaration TPS/TVQ', sous: 'Trimestre 3', ton: 'n', ouvrir: 'rappels' },
    // (2026-11-22, lot 2) Les publications sociales : prévue (glissable) et retenue pour rupture.
    { date: '2026-11-19', heure: '19:00', sorte: 'social', id: 'sq-a1', titre: 'Manteau Aurore · facebook', sous: 'La laine qui tient l’automne', deplacable: true, ton: 'a', ouvrir: 'sociaux' },
    { date: '2026-11-24', heure: '10:00', sorte: 'social', id: 'sq-a2', titre: 'Robe Solstice · pinterest', sous: '', retenue: true, deplacable: true, ton: 'r', ouvrir: 'sociaux' },
  ] }, 'sociaux:replanifier': { ok: true, quand: '2026-11-20T19:00:00.000Z' } },
  'vehicules.js': (function(){
    var TYPES = [
      { cle: 'essence', nom: 'Essence / recharge', entiere: false },
      { cle: 'entretien', nom: 'Entretien (huile, pneus, lavage)', entiere: false },
      { cle: 'reparations', nom: 'Réparations', entiere: false },
      { cle: 'assurance', nom: 'Assurance', entiere: false },
      { cle: 'immatriculation', nom: 'Immatriculation et permis', entiere: false },
      { cle: 'interets', nom: 'Intérêts sur le prêt auto', entiere: false },
      { cle: 'location', nom: 'Location (crédit-bail)', entiere: false },
      { cle: 'stationnement', nom: 'Stationnement (affaires)', entiere: true },
      { cle: 'peage', nom: 'Péages (affaires)', entiere: true },
      { cle: 'autre', nom: 'Autre frais de véhicule', entiere: false },
    ];
    var RAISONS = [
      { cle: 'fournisseur', nom: 'Visite fournisseur' },
      { cle: 'livraison', nom: 'Livraison à un client' },
      { cle: 'poste', nom: 'Bureau de poste / transporteur' },
      { cle: 'achats', nom: 'Achats pour l’entreprise' },
      { cle: 'banque', nom: 'Banque' },
      { cle: 'evenement', nom: 'Salon, marché, événement' },
      { cle: 'photos', nom: 'Séance photo' },
      { cle: 'client', nom: 'Rencontre client' },
      { cle: 'autre', nom: 'Autre raison d’affaires' },
    ];
    var ecrit = { ok: true, id: 'veh_mh8k2a' };
    var ECRITURES = {
      'vehicules:ecrire': ecrit, 'vehicules:odometre': ecrit, 'vehicules:supprimer': { ok: true, id: '' },
      'vehicules:deplacement': { ok: true, id: 'dep_mh8k2b' }, 'vehicules:deplacementOter': { ok: true, id: '' },
      'vehicules:changement': { ok: true, id: 'chg_mh8k2c' },
    };
    // Un déplacement, dans la forme exacte du cœur (deplacementEcrireCoeur).
    var dep = function(id, date, veh, depart, dest, raison, detail, km, ar, odo, cmd){
      return { id: id, date: date, vehiculeId: veh, depart: depart, destination: dest, raison: raison,
        detail: detail, km: km, allerRetour: !!ar, kmSaisis: odo ? null : (ar ? km / 2 : km),
        odoDebut: odo ? odo[0] : null, odoFin: odo ? odo[1] : null, commande: cmd || '' };
    };
    // ═══ L'ANNÉE GARNIE : 2025, trois véhicules dont un retiré en cours d'année,
    // douze déplacements (plus d'une page), un changement, six dépenses dont une
    // non rattachée — donc un bilan qui a UN point à compléter.
    var VEH_2025 = [
      { id: 'veh_civic', nom: 'Civic 2021', marque: 'Honda', modele: 'Civic', annee: '2021', plaque: 'F12 ABC',
        acquisLe: '2021-05-14', odometreAcquis: 12, retireLe: '', odometreRetrait: null, notes: 'Auto principale — pneus d’hiver au garage Lachance.',
        enService: true, odometre: { debut: 48210, fin: 49852, km: 1642, source: { debut: 'fin 2024', fin: 'saisi' },
          manque: [], saisi: { fin: 49852 } } },
      { id: 'veh_transit', nom: 'Transit Connect', marque: 'Ford', modele: 'Transit Connect', annee: '2023', plaque: 'G45 KLM',
        acquisLe: '2025-06-02', odometreAcquis: 21500, retireLe: '', odometreRetrait: null, notes: '',
        enService: true, odometre: { debut: 21500, fin: 22510, km: 1010, source: { debut: 'acquisition', fin: 'début 2026' },
          manque: [], saisi: {} } },
      { id: 'veh_corolla', nom: 'Corolla 2015', marque: 'Toyota', modele: 'Corolla', annee: '2015', plaque: 'B77 XYZ',
        acquisLe: '2015-03-01', odometreAcquis: 0, retireLe: '2025-06-01', odometreRetrait: 182390, notes: 'Vendue en juin 2025.',
        enService: true, odometre: { debut: 181990, fin: 182390, km: 400, source: { debut: 'saisi', fin: 'retrait' },
          manque: [], saisi: { debut: 181990 } } },
    ];
    var DEP_2025 = [
      dep('dep01', '2025-12-18', 'veh_civic', 'Boutique Sandriza', 'Entrepôt Textiles Laval', 'fournisseur', 'Commande de tissus d’hiver', 42.6, false),
      dep('dep02', '2025-12-02', 'veh_transit', 'Boutique Sandriza', 'Mme Tremblay, Boucherville', 'livraison', '', 46, true, null, '10482'),
      dep('dep03', '2025-11-20', 'veh_civic', 'Boutique Sandriza', 'Salon Mode Québec, Québec', 'evenement', 'Kiosque au salon', 310, true),
      dep('dep04', '2025-11-04', 'veh_transit', 'Boutique Sandriza', 'Studio Lumière, Montréal', 'photos', 'Collection hiver', 88, false, [22390, 22478]),
      dep('dep05', '2025-10-21', 'veh_civic', 'Boutique Sandriza', 'Postes Canada, Longueuil', 'poste', '', 23.4, true),
      dep('dep06', '2025-10-09', 'veh_transit', 'Boutique Sandriza', 'Costco, Brossard', 'achats', 'Emballages et cintres', 31.6, true),
      dep('dep07', '2025-09-15', 'veh_civic', 'Boutique Sandriza', 'Banque Nationale, centre-ville', 'banque', '', 12.2, true),
      dep('dep08', '2025-08-27', 'veh_transit', 'Boutique Sandriza', 'Marché Jean-Talon', 'evenement', 'Marché d’été', 205.4, false),
      dep('dep09', '2025-07-30', 'veh_civic', 'Boutique Sandriza', 'Bureau du comptable, Saint-Lambert', 'autre', 'Revue des états financiers', 64.8, true),
      dep('dep10', '2025-07-08', 'veh_civic', 'Boutique Sandriza', 'Atelier Rivière, Saint-Hyacinthe', 'fournisseur', 'Échantillons', 118, true),
      dep('dep11', '2025-05-12', 'veh_corolla', 'Boutique Sandriza', 'Client corporatif, Laval', 'client', 'Présentation de la collection', 96, true),
      dep('dep12', '2025-03-03', 'veh_corolla', 'Boutique Sandriza', 'Imprimerie Dumont', 'fournisseur', 'Étiquettes et cartes', 54, true),
    ];
    var CHG = [
      { id: 'chg01', date: '2025-06-02', ancienId: 'veh_corolla', odoAncien: 182390, nouveauId: 'veh_transit',
        odoNouveau: 21500, motif: 'Vente — remplacée par la fourgonnette' },
    ];
    var DEPENSES_2025 = [
      { id: 'e1', date: '2025-11-28', fournisseur: 'Petro-Canada', description: 'Plein d’essence', montant: 72.40, tps: 3.62, tvq: 7.22,
        vehiculeId: 'veh_civic', type: 'essence', typeNom: 'Essence / recharge', part: 0.3477, partEtablie: true, deductible: 25.17 },
      { id: 'e2', date: '2025-10-15', fournisseur: 'Canadian Tire', description: 'Changement d’huile', montant: 89.95, tps: 4.50, tvq: 8.97,
        vehiculeId: 'veh_civic', type: 'entretien', typeNom: 'Entretien (huile, pneus, lavage)', part: 0.3477, partEtablie: true, deductible: 31.28 },
      { id: 'e3', date: '2025-09-01', fournisseur: 'Intact Assurance', description: 'Prime annuelle', montant: 1240, tps: 0, tvq: 0,
        vehiculeId: 'veh_transit', type: 'assurance', typeNom: 'Assurance', part: 0.3673, partEtablie: true, deductible: 455.45 },
      { id: 'e4', date: '2025-08-12', fournisseur: 'Indigo', description: 'Stationnement — Marché Jean-Talon', montant: 18, tps: 0.78, tvq: 1.56,
        vehiculeId: 'veh_transit', type: 'stationnement', typeNom: 'Stationnement (affaires)', part: 1, partEtablie: true, deductible: 18 },
      { id: 'e5', date: '2025-07-07', fournisseur: 'Esso', description: '', montant: 55, tps: 2.75, tvq: 5.49,
        vehiculeId: '', type: 'essence', typeNom: 'Essence / recharge', part: 0.3578, partEtablie: true, deductible: 19.68 },
      { id: 'e6', date: '2025-04-03', fournisseur: 'SAAQ', description: 'Immatriculation 2025', montant: 312.50, tps: 0, tvq: 0,
        vehiculeId: 'veh_corolla', type: 'immatriculation', typeNom: 'Immatriculation et permis', part: 0.375, partEtablie: true, deductible: 117.19 },
    ];
    var BILAN_2025 = { ok: true, annee: 2025, complet: false,
      vehicules: [
        { id: 'veh_civic', nom: 'Civic 2021', kmTotal: 1642, kmAffaires: 571, kmPersonnels: 1071, part: 0.3477,
          odometre: { debut: 48210, fin: 49852, source: { debut: 'fin 2024', fin: 'saisi' } },
          depenses: { n: 2, total: 162.35, parType: { essence: 72.40, entretien: 89.95 } },
          deductible: 56.45, tps: 8.12, tvq: 16.19, tpsAdmissible: 2.82, tvqAdmissible: 5.63, manque: [] },
        { id: 'veh_transit', nom: 'Transit Connect', kmTotal: 1010, kmAffaires: 371, kmPersonnels: 639, part: 0.3673,
          odometre: { debut: 21500, fin: 22510, source: { debut: 'acquisition', fin: 'début 2026' } },
          depenses: { n: 2, total: 1258, parType: { assurance: 1240, stationnement: 18 } },
          deductible: 473.45, tps: 0.78, tvq: 1.56, tpsAdmissible: 0.78, tvqAdmissible: 1.56, manque: [] },
        { id: 'veh_corolla', nom: 'Corolla 2015', kmTotal: 400, kmAffaires: 150, kmPersonnels: 250, part: 0.375,
          odometre: { debut: 181990, fin: 182390, source: { debut: 'saisi', fin: 'retrait' } },
          depenses: { n: 1, total: 312.50, parType: { immatriculation: 312.50 } },
          deductible: 117.19, tps: 0, tvq: 0, tpsAdmissible: 0, tvqAdmissible: 0, manque: [] },
        // La ligne des dépenses NON RATTACHÉES (bilanCoeur, ligne(null)).
        { id: '', nom: '', kmTotal: null, kmAffaires: 0, kmPersonnels: null, part: 0.3578, odometre: null,
          depenses: { n: 1, total: 55, parType: { essence: 55 } },
          deductible: 19.68, tps: 2.75, tvq: 5.49, tpsAdmissible: 0.98, tvqAdmissible: 1.96, manque: ['depenses-non-rattachees'] },
      ],
      total: { kmTotal: 3052, kmAffaires: 1092, part: 0.3578, depenses: 1787.85, deductible: 666.77,
        tpsAdmissible: 4.58, tvqAdmissible: 9.15, nDeplacements: 12 } };
    var GARNI = { ok: true, annee: 2025, annees: ['2026', '2025', '2024'],
      vehicules: VEH_2025, deplacements: DEP_2025, changements: CHG, depenses: DEPENSES_2025,
      bilan: BILAN_2025, types: TYPES, raisons: RAISONS, peutAjouter: true, peutModifier: true, peutSupprimer: true };
    var LECTURE = Object.assign({}, GARNI, { peutAjouter: false, peutModifier: false, peutSupprimer: false });

    // ═══ LA DPA (2026-10-02) — mêmes formes que pont.js (vehiculesDonnees) et
    // vehicules.js (dpaCoeur) : une ligne par année, de la mise en service à
    // l'année affichée. ⚠ Le tableau est RECALCULÉ ici selon les règles du cœur
    // (30 % dégressif, première année, vente) plutôt que tapé à la main : douze
    // lignes recopiées à la main finissent par ne plus s'additionner.
    var r2 = function(n){ return Math.round(n * 100) / 100; };
    var tableDpa = function(o){
      // o : { cout, an0, anFin, premiere: [taux, regle], parts: {an: part}, vente: { an, prix }, demandee: {an: x} }
      var L = [], fnacc = 0;
      for (var an = o.an0; an <= o.anFin; an++) {
        var debut = fnacc, ajout = an === o.an0 ? o.cout : 0;
        var vendu = !!(o.vente && o.vente.an === an);
        var max, regle, rec = 0, pf = 0;
        if (vendu) { var reste = debut + ajout - Math.min(o.vente.prix, o.cout); max = 0; regle = 'vente';
          if (reste < 0) rec = -reste; else pf = reste; }
        else if (an === o.an0) { max = o.premiere[0] * ajout; regle = o.premiere[1]; }
        else { max = 0.3 * debut; regle = '30 %'; }
        max = r2(max);
        var voulu = o.demandee && o.demandee[an] != null ? o.demandee[an] : null;
        var dpa = voulu != null ? Math.min(voulu, max) : max;
        var part = (o.parts && o.parts[an] != null) ? o.parts[an] : null, f = part == null ? 1 : part;
        var fin = vendu ? 0 : r2(debut + ajout - dpa);
        L.push({ annee: an, fnaccDebut: r2(debut), ajout: ajout, dpaMax: max, dpaDemandee: dpa,
          reduite: voulu != null && voulu < max, regle: regle, part: part, partEtablie: part != null,
          deductible: r2(dpa * f), recuperation: r2(rec * f), perteFinale: r2(pf * f), fnaccFin: fin, vendu: vendu });
        fnacc = fin;
      }
      return L;
    };
    var dpaDe = function(classe, cout, plafond, mes, lignes){
      return { applicable: true, raison: '', classe: classe, cout: cout, plafond: plafond, miseEnService: mes, lignes: lignes };
    };
    var ligneAn = function(d, an){ var l = null; (d.lignes || []).forEach(function(x){ if (x.annee === an) l = x; }); return l; };
    var pourBilan = function(d, an){
      return { applicable: d.applicable, raison: d.raison, classe: d.classe || '', cout: d.cout || 0,
        plafond: d.plafond || null, miseEnService: d.miseEnService || '', ligne: ligneAn(d, an) };
    };
    // Civic : voiture de tourisme achetée 38 500 $ en 2021, au-dessus du plafond → 10.1, coût ramené à 30 000 $.
    var DPA_CIVIC_2025 = dpaDe('10.1', 30000, { montant: 30000, source: 'table', aConfirmer: false }, '2021-05-14',
      tableDpa({ cout: 30000, an0: 2021, anFin: 2025, premiere: [0.45, 'IIA × 1,5'],
        parts: { 2021: 0.31, 2022: 0.33, 2023: 0.36, 2024: 0.34, 2025: 0.3477 } }));
    // Transit : camionnette (pas une voiture de tourisme) → 10, mise en service en 2025, sans demi-année.
    var DPA_TRANSIT_2025 = dpaDe('10', 42000, null, '2025-06-02',
      tableDpa({ cout: 42000, an0: 2025, anFin: 2025, premiere: [0.3, 'sans demi-année'], parts: { 2025: 0.3673 } }));
    // Corolla : achetée 21 000 $ en 2015 (demi-année), vendue 400 $ en 2025 → PERTE FINALE.
    var DPA_COROLLA_2025 = dpaDe('10', 21000, null, '2015-03-01',
      tableDpa({ cout: 21000, an0: 2015, anFin: 2025, premiere: [0.15, 'demi-année'],
        parts: { 2015: 0.4, 2016: 0.4, 2017: 0.42, 2018: 0.41, 2019: 0.4, 2020: 0.22, 2021: 0.3, 2022: 0.35, 2023: 0.38, 2024: 0.37, 2025: 0.375 },
        vente: { an: 2025, prix: 400 } }));
    var FICHE_DPA = {
      veh_civic: { modeAcquisition: 'achat', prixAvantTaxes: 38500, taxesNonRecuperees: 0, classeDpa: '', classeDeduite: '10.1',
        tourisme: true, zeroEmission: false, miseEnService: '', prixDisposition: null, plafondDpa: null, dpaDemandee: {}, dpa: DPA_CIVIC_2025 },
      veh_transit: { modeAcquisition: 'achat', prixAvantTaxes: 42000, taxesNonRecuperees: 0, classeDpa: '', classeDeduite: '10',
        tourisme: false, zeroEmission: false, miseEnService: '', prixDisposition: null, plafondDpa: null, dpaDemandee: {}, dpa: DPA_TRANSIT_2025 },
      veh_corolla: { modeAcquisition: 'achat', prixAvantTaxes: 21000, taxesNonRecuperees: 0, classeDpa: '', classeDeduite: '10',
        tourisme: true, zeroEmission: false, miseEnService: '', prixDisposition: 400, plafondDpa: null, dpaDemandee: {}, dpa: DPA_COROLLA_2025 },
    };
    VEH_2025.forEach(function(v){ Object.assign(v, FICHE_DPA[v.id]); });
    BILAN_2025.vehicules.forEach(function(l){ l.dpa = l.id ? pourBilan(FICHE_DPA[l.id].dpa, 2025) : null; });
    var sommeDpa = function(bil, k){ return r2(bil.vehicules.reduce(function(s, l){ return s + ((l.dpa && l.dpa.ligne) ? l.dpa.ligne[k] : 0); }, 0)); };
    BILAN_2025.total.dpaDeductible = sommeDpa(BILAN_2025, 'deductible');
    BILAN_2025.total.recuperation = sommeDpa(BILAN_2025, 'recuperation');
    BILAN_2025.total.perteFinale = sommeDpa(BILAN_2025, 'perteFinale');

    // ═══ LES ÉTATS DE LA DPA, 2026 : une DPA demandée RÉDUITE (Civic), un véhicule
    // zéro émission dont le plafond est À CONFIRMER, un COÛT MANQUANT, et une
    // LOCATION (le dernier : c'est lui qu'ouvre « vehicule-modifier »).
    var odo26 = function(d, f){ return { debut: d, fin: f, km: f - d, source: { debut: 'fin 2025', fin: 'saisi' }, manque: [], saisi: { fin: f } }; };
    var DPA_CIVIC_2026 = dpaDe('10.1', 30000, { montant: 30000, source: 'table', aConfirmer: false }, '2021-05-14',
      tableDpa({ cout: 30000, an0: 2021, anFin: 2026, premiere: [0.45, 'IIA × 1,5'],
        parts: { 2021: 0.31, 2022: 0.33, 2023: 0.36, 2024: 0.34, 2025: 0.3477, 2026: 0.35 }, demandee: { 2026: 500 } }));
    var DPA_M3_2026 = dpaDe('54', 55000, { montant: 61000, source: 'dernier-connu', aConfirmer: true }, '2026-03-15',
      tableDpa({ cout: 55000, an0: 2026, anFin: 2026, premiere: [0.55, 'IIA 55 %'], parts: { 2026: 0.42 } }));
    var base26 = { marque: '', modele: '', annee: '', plaque: '', odometreAcquis: null, retireLe: '', odometreRetrait: null,
      notes: '', enService: true, taxesNonRecuperees: 0, classeDpa: '', tourisme: true, zeroEmission: false,
      miseEnService: '', prixDisposition: null, plafondDpa: null, dpaDemandee: {} };
    var VEH_ETATS = [
      Object.assign({}, base26, { id: 'veh_civic', nom: 'Civic 2021', marque: 'Honda', modele: 'Civic', annee: '2021', acquisLe: '2021-05-14',
        modeAcquisition: 'achat', prixAvantTaxes: 38500, classeDeduite: '10.1', dpaDemandee: { 2026: 500 },
        odometre: odo26(49852, 51302), dpa: DPA_CIVIC_2026 }),
      Object.assign({}, base26, { id: 'veh_m3', nom: 'Model 3', marque: 'Tesla', modele: 'Model 3', annee: '2026', acquisLe: '2026-03-15',
        modeAcquisition: 'achat', prixAvantTaxes: 55000, zeroEmission: true, classeDeduite: '54',
        odometre: { debut: 12, fin: 9812, km: 9800, source: { debut: 'acquisition', fin: 'saisi' }, manque: [], saisi: { fin: 9812 } },
        dpa: DPA_M3_2026 }),
      Object.assign({}, base26, { id: 'veh_soul', nom: 'Kia Soul', marque: 'Kia', modele: 'Soul', annee: '2024', acquisLe: '2026-02-10',
        modeAcquisition: 'achat', prixAvantTaxes: null, classeDeduite: '10',
        odometre: { debut: 30100, fin: 34100, km: 4000, source: { debut: 'saisi', fin: 'saisi' }, manque: [], saisi: { debut: 30100, fin: 34100 } },
        dpa: { applicable: false, raison: 'cout-manquant', classe: '', cout: 0, plafond: null, miseEnService: '', lignes: [] } }),
      Object.assign({}, base26, { id: 'veh_loc', nom: 'Escape louée', marque: 'Ford', modele: 'Escape', annee: '2025', acquisLe: '2025-09-01',
        modeAcquisition: 'location', prixAvantTaxes: null, classeDeduite: '10',
        odometre: { debut: 6400, fin: 21400, km: 15000, source: { debut: 'fin 2025', fin: 'saisi' }, manque: [], saisi: { fin: 21400 } },
        dpa: { applicable: false, raison: 'location', classe: '', cout: 0, plafond: null, miseEnService: '', lignes: [] } }),
    ];
    var ligneEtat = function(v, kmT, kmA, part, dep, manque){
      return { id: v.id, nom: v.nom, kmTotal: kmT, kmAffaires: kmA, kmPersonnels: kmT - kmA, part: part,
        odometre: { debut: v.odometre.debut, fin: v.odometre.fin, source: v.odometre.source },
        depenses: dep, deductible: r2(dep.total * part), tps: 0, tvq: 0, tpsAdmissible: 0, tvqAdmissible: 0,
        manque: manque, dpa: pourBilan(v.dpa, 2026) };
    };
    var BILAN_ETATS = { ok: true, annee: 2026, complet: false, vehicules: [
      ligneEtat(VEH_ETATS[0], 1450, 507.5, 0.35, { n: 1, total: 64.10, parType: { essence: 64.10 } }, []),
      ligneEtat(VEH_ETATS[1], 9800, 4116, 0.42, { n: 1, total: 1450, parType: { assurance: 1450 } }, ['dpa-plafond']),
      ligneEtat(VEH_ETATS[2], 4000, 1200, 0.30, { n: 1, total: 298, parType: { immatriculation: 298 } }, ['dpa-cout']),
      ligneEtat(VEH_ETATS[3], 15000, 6000, 0.40, { n: 1, total: 4200, parType: { location: 4200 } }, []),
    ] };
    BILAN_ETATS.total = { kmTotal: 30250, kmAffaires: 11823.5, part: 0.3909, depenses: 6012.10,
      deductible: r2(BILAN_ETATS.vehicules.reduce(function(s, l){ return s + l.deductible; }, 0)),
      tpsAdmissible: 0, tvqAdmissible: 0, nDeplacements: 0,
      dpaDeductible: sommeDpa(BILAN_ETATS, 'deductible'), recuperation: 0, perteFinale: 0 };
    var DPA_ETATS = { ok: true, annee: 2026, annees: ['2026', '2025'], vehicules: VEH_ETATS, deplacements: [], changements: [],
      depenses: [], bilan: BILAN_ETATS, types: TYPES, raisons: RAISONS, peutAjouter: true, peutModifier: true, peutSupprimer: true };

    // ═══ L'ANNÉE EN COURS, ODOMÈTRE INCOMPLET : la fin 2026 n'est pas relevée, et
    // un véhicule acquis cette année n'a AUCUN odomètre. Les parts ne sont pas
    // établies — les dépenses se déclarent en entier, et le bilan le DIT.
    var SANS_ODO = { ok: true, annee: 2026, annees: ['2026', '2025'],
      vehicules: [
        { id: 'veh_civic', nom: 'Civic 2021', marque: 'Honda', modele: 'Civic', annee: '2021', plaque: 'F12 ABC',
          acquisLe: '2021-05-14', odometreAcquis: 12, retireLe: '', odometreRetrait: null, notes: '', enService: true,
          odometre: { debut: 49852, fin: null, km: null, source: { debut: 'fin 2025', fin: '' }, manque: ['fin'], saisi: {} } },
        { id: 'veh_soul', nom: 'Kia Soul', marque: 'Kia', modele: 'Soul', annee: '2024', plaque: '',
          acquisLe: '2026-02-10', odometreAcquis: null, retireLe: '', odometreRetrait: null, notes: '', enService: true,
          odometre: { debut: null, fin: null, km: null, source: { debut: '', fin: '' }, manque: ['debut', 'fin'], saisi: {} } },
      ],
      deplacements: [
        dep('dep21', '2026-09-24', 'veh_civic', 'Boutique Sandriza', 'Entrepôt Textiles Laval', 'fournisseur', '', 42.6, false),
        dep('dep22', '2026-09-03', 'veh_civic', 'Boutique Sandriza', 'Postes Canada, Longueuil', 'poste', '', 23.4, true),
      ],
      changements: [],
      depenses: [
        { id: 'e21', date: '2026-09-12', fournisseur: 'Shell', description: '', montant: 64.10, tps: 3.21, tvq: 6.39,
          vehiculeId: 'veh_civic', type: 'essence', typeNom: 'Essence / recharge', part: 1, partEtablie: false, deductible: 64.10 },
        { id: 'e22', date: '2026-03-01', fournisseur: 'SAAQ', description: 'Immatriculation 2026', montant: 298.00, tps: 0, tvq: 0,
          vehiculeId: 'veh_soul', type: 'immatriculation', typeNom: 'Immatriculation et permis', part: 1, partEtablie: false, deductible: 298 },
      ],
      bilan: { ok: true, annee: 2026, complet: false,
        vehicules: [
          { id: 'veh_civic', nom: 'Civic 2021', kmTotal: null, kmAffaires: 66, kmPersonnels: null, part: null,
            odometre: { debut: 49852, fin: null, source: { debut: 'fin 2025', fin: '' } },
            depenses: { n: 1, total: 64.10, parType: { essence: 64.10 } },
            deductible: 64.10, tps: 3.21, tvq: 6.39, tpsAdmissible: 3.21, tvqAdmissible: 6.39, manque: ['odometre-fin'] },
          { id: 'veh_soul', nom: 'Kia Soul', kmTotal: null, kmAffaires: 0, kmPersonnels: null, part: null,
            odometre: { debut: null, fin: null, source: { debut: '', fin: '' } },
            depenses: { n: 1, total: 298, parType: { immatriculation: 298 } },
            deductible: 298, tps: 0, tvq: 0, tpsAdmissible: 0, tvqAdmissible: 0,
            manque: ['odometre-debut', 'odometre-fin', 'aucun-deplacement'] },
        ],
        total: { kmTotal: 0, kmAffaires: 66, part: null, depenses: 362.10, deductible: 362.10,
          tpsAdmissible: 3.21, tvqAdmissible: 6.39, nDeplacements: 2 } },
      types: TYPES, raisons: RAISONS, peutAjouter: true, peutModifier: true, peutSupprimer: true };

    // ═══ AUCUN VÉHICULE : l'écran vide doit APPELER à inscrire le premier.
    var VIDE = { ok: true, annee: 2026, annees: ['2026'], vehicules: [], deplacements: [], changements: [], depenses: [],
      bilan: { ok: true, annee: 2026, complet: true, vehicules: [],
        total: { kmTotal: 0, kmAffaires: 0, part: null, depenses: 0, deductible: 0, tpsAdmissible: 0, tvqAdmissible: 0, nDeplacements: 0 } },
      types: TYPES, raisons: RAISONS, peutAjouter: true, peutModifier: true, peutSupprimer: true };

    // ═══ LES MARQUES ET MODÈLES (2026-10-02) — forme de vehiculesDonnees :
    // catalogue: { base, annees: { AAAA: {…} }, maj }. Extrait de CATALOGUE_BASE
    // (vehicules.js), mot pour mot.
    var CAT_BASE = {
      'Chevrolet': ['Blazer', 'Bolt EUV', 'Colorado', 'Equinox', 'Malibu', 'Silverado 1500', 'Silverado 2500HD', 'Suburban', 'Tahoe', 'Trailblazer', 'Traverse', 'Trax'],
      'Ford': ['Bronco', 'Bronco Sport', 'Edge', 'Escape', 'Expedition', 'Explorer', 'F-150', 'F-150 Lightning', 'Maverick', 'Mustang', 'Mustang Mach-E', 'Ranger', 'Transit', 'Transit Connect'],
      'Honda': ['Accord', 'Civic', 'CR-V', 'HR-V', 'Odyssey', 'Passport', 'Pilot', 'Prologue', 'Ridgeline'],
      'Hyundai': ['Elantra', 'Ioniq 5', 'Ioniq 6', 'Kona', 'Palisade', 'Santa Cruz', 'Santa Fe', 'Sonata', 'Tucson', 'Venue'],
      'Kia': ['Carnival', 'EV6', 'EV9', 'Forte', 'K5', 'Niro', 'Seltos', 'Sorento', 'Soul', 'Sportage', 'Telluride'],
      'Tesla': ['Cybertruck', 'Model 3', 'Model S', 'Model X', 'Model Y'],
      'Toyota': ['4Runner', 'bZ4X', 'Camry', 'Corolla', 'Corolla Cross', 'Grand Highlander', 'Highlander', 'Prius', 'RAV4', 'RAV4 Prime', 'Sequoia', 'Sienna', 'Tacoma', 'Tundra', 'Venza'],
    };
    // Une année mise à jour depuis la NHTSA : de nouveaux modèles 2026 (Prelude,
    // EV3, bZ) et une marque absente de la base (Rivian).
    var CAT_2026 = {
      'Honda': ['Accord', 'Civic', 'CR-V', 'HR-V', 'Odyssey', 'Passport', 'Pilot', 'Prelude', 'Prologue', 'Ridgeline'],
      'Kia': ['Carnival', 'EV3', 'EV6', 'EV9', 'K4', 'K5', 'Niro', 'Seltos', 'Sorento', 'Soul', 'Sportage', 'Telluride'],
      'Toyota': ['4Runner', 'bZ', 'Camry', 'Corolla', 'Corolla Cross', 'Crown', 'Grand Highlander', 'Highlander', 'Prius', 'RAV4', 'Sequoia', 'Sienna', 'Tacoma', 'Tundra'],
      'Rivian': ['R1S', 'R1T', 'R2'],
    };
    var CATALOGUE_BASE_SEULE = { base: CAT_BASE, annees: {}, maj: '' };
    var CATALOGUE_2026 = { base: CAT_BASE, annees: { '2026': CAT_2026 }, maj: '2026-09-30T14:12:00.000Z' };
    GARNI.catalogue = CATALOGUE_BASE_SEULE;
    VIDE.catalogue = CATALOGUE_BASE_SEULE;
    DPA_ETATS.catalogue = CATALOGUE_2026;
    var vehiculeSimple = function(id, nom, marque, modele, annee){
      return Object.assign({}, base26, { id: id, nom: nom, marque: marque, modele: modele, annee: annee, acquisLe: '2026-04-01',
        modeAcquisition: 'achat', prixAvantTaxes: null, classeDeduite: '10',
        odometre: { debut: 5, fin: null, km: null, source: { debut: 'acquisition', fin: '' }, manque: ['fin'], saisi: {} },
        dpa: { applicable: false, raison: 'cout-manquant', classe: '', cout: 0, plafond: null, miseEnService: '', lignes: [] } });
    };
    // Le dernier véhicule est celui qu'ouvre « vehicule-modifier ».
    var AVEC_EV3 = Object.assign({}, DPA_ETATS, { vehicules: VEH_ETATS.concat([vehiculeSimple('veh_ev3', 'EV3 2026', 'Kia', 'EV3', '2026')]) });
    var AVEC_AUTRE = Object.assign({}, DPA_ETATS, { vehicules: VEH_ETATS.concat([vehiculeSimple('veh_gr', 'Corolla GR', 'Toyota', 'GR Corolla Morizo', '2025')]) });
    var AVEC_MARQUE_AUTRE = Object.assign({}, DPA_ETATS, { vehicules: VEH_ETATS.concat([vehiculeSimple('veh_lada', 'Niva', 'Lada', 'Niva Legend', '2024')]) });

    // ═══ L ODOMETRE PROPOSE (2026-10-02) : le site donne `dernierOdometre`
    // (vehicules.js, dernierOdometre). Et les tableaux B / C, absents ici.
    var DERNIER = { veh_civic: 49852, veh_transit: 22510, veh_corolla: 182390 };
    VEH_2025.forEach(function(v){
      v.dernierOdometre = DERNIER[v.id];
      v.tableaux = { tourisme: v.tourisme !== false, jours: 365, b: null, c: null };
      v.prixDetailSuggere = null;
    });

    // ═══ LES TABLEAUX B ET C (voiture de tourisme), 2026 — formes de
    // tableauxBC (vehicules.js) : une voiture FINANCÉE dont les intérêts dépassent
    // le plafond (B), une voiture LOUÉE dont la location est bornée par le prix de
    // détail suggéré (C), et une autre louée SANS ce prix (manque location-pds).
    var nuDpa = function(raison){ return { applicable: false, raison: raison, classe: '', cout: 0, plafond: null, miseEnService: '', lignes: [] }; };
    var TB = { paye: 4200, plafondMensuel: 300, aConfirmer: false, plafond: 3650, admis: 3650, rapport: 3650 / 4200 };
    var TC = { paye: 9600, plafondMensuel: 950, aConfirmer: true, plafondB: 11558.33, plafondC: 8036.2, prixDetailSuggere: 52000, admis: 8036.2, rapport: 8036.2 / 9600 };
    var TC2 = { paye: 6000, plafondMensuel: 950, aConfirmer: true, plafondB: 11558.33, plafondC: null, prixDetailSuggere: null, admis: 6000, rapport: 1 };
    var VEH_BC = [
      Object.assign({}, base26, { id: 'veh_cfin', nom: 'Civic financée', marque: 'Honda', modele: 'Civic', annee: '2024', acquisLe: '2024-03-01',
        modeAcquisition: 'achat', prixAvantTaxes: null, classeDeduite: '10', dernierOdometre: 31840,
        odometre: odo26(18200, 31840), dpa: nuDpa('cout-manquant'),
        tableaux: { tourisme: true, jours: 365, b: TB, c: null } }),
      Object.assign({}, base26, { id: 'veh_esc', nom: 'Escape louée', marque: 'Ford', modele: 'Escape', annee: '2025', acquisLe: '2025-09-01',
        modeAcquisition: 'location', prixDetailSuggere: 52000, classeDeduite: '10', dernierOdometre: 21400,
        odometre: odo26(6400, 21400), dpa: nuDpa('location'),
        tableaux: { tourisme: true, jours: 365, b: null, c: TC } }),
      Object.assign({}, base26, { id: 'veh_cx5', nom: 'CX-5 louée', marque: 'Mazda', modele: 'CX-5', annee: '2026', acquisLe: '2026-01-15',
        modeAcquisition: 'location', prixDetailSuggere: null, classeDeduite: '10', dernierOdometre: 14300,
        odometre: { debut: 20, fin: 14300, km: 14280, source: { debut: 'acquisition', fin: 'saisi' }, manque: [], saisi: { fin: 14300 } },
        dpa: nuDpa('location'), tableaux: { tourisme: true, jours: 351, b: null, c: TC2 } }),
    ];
    var depBC = function(id, date, four, veh, type, typeNom, m, part){
      return { id: id, date: date, fournisseur: four, description: '', montant: m, tps: 0, tvq: 0, vehiculeId: veh,
        type: type, typeNom: typeNom, part: part, partEtablie: true, deductible: Math.round(m * part * 100) / 100 };
    };
    var DEP_BC = [
      depBC('b1', '2026-09-01', 'Banque Nationale', 'veh_cfin', 'interets', 'Intérêts sur le prêt auto', 4200, 0.4 * TB.rapport),
      depBC('c1', '2026-09-01', 'Ford Crédit', 'veh_esc', 'location', 'Location (crédit-bail)', 9600, 0.5 * TC.rapport),
      depBC('c2', '2026-09-01', 'Mazda Crédit', 'veh_cx5', 'location', 'Location (crédit-bail)', 6000, 0.45),
    ];
    var ligneBC = function(v, kmA, part, type, m, manque){
      var l = ligneEtat(v, v.odometre.km, kmA, part, { n: 1, total: m, parType: (function(o){ o[type] = m; return o; })({}) }, manque);
      l.tableaux = v.tableaux;
      l.deductible = Math.round(m * part * (type === 'interets' ? TB.rapport : (v.tableaux.c ? v.tableaux.c.rapport : 1)) * 100) / 100;
      return l;
    };
    var BILAN_BC = { ok: true, annee: 2026, complet: false, vehicules: [
      ligneBC(VEH_BC[0], 5456, 0.4, 'interets', 4200, []),
      ligneBC(VEH_BC[1], 7500, 0.5, 'location', 9600, []),
      ligneBC(VEH_BC[2], 6426, 0.45, 'location', 6000, ['location-pds']),
    ] };
    BILAN_BC.total = { kmTotal: 42920, kmAffaires: 19382, part: 0.4516, depenses: 19800,
      deductible: r2(BILAN_BC.vehicules.reduce(function(s, l){ return s + l.deductible; }, 0)),
      tpsAdmissible: 0, tvqAdmissible: 0, nDeplacements: 0, dpaDeductible: 0, recuperation: 0, perteFinale: 0 };
    var TAB_BC = { ok: true, annee: 2026, annees: ['2026', '2025'], vehicules: VEH_BC, deplacements: [], changements: [],
      depenses: DEP_BC, bilan: BILAN_BC, types: TYPES, raisons: RAISONS, catalogue: CATALOGUE_2026,
      peutAjouter: true, peutModifier: true, peutSupprimer: true };

    // ═══ L ANNEE FERMEE AUTOMATIQUEMENT (2026-10-02) : le site a releve le
    // dernier odometre connu au 31 decembre 2025, 23 h 59 — source 'auto',
    // odometre.auto, saisi.finAuto (vehicules.js, la cloture automatique).
    var CIVIC_AUTO = Object.assign({}, VEH_2025[0], {
      odometre: { debut: 48210, fin: 49852, km: 1642, source: { debut: 'fin 2024', fin: 'auto' },
        auto: { debut: false, fin: true }, manque: [], saisi: { fin: 49852, finAuto: true } } });
    var AUTO_2025 = Object.assign({}, GARNI, { vehicules: [CIVIC_AUTO].concat(VEH_2025.slice(1)),
      bilan: Object.assign({}, BILAN_2025, { vehicules: [Object.assign({}, BILAN_2025.vehicules[0],
        { odometre: { debut: 48210, fin: 49852, source: { debut: 'fin 2024', fin: 'auto' } } })].concat(BILAN_2025.vehicules.slice(1)) }) });

    var avec = function(donnees){
      return Object.assign({ 'vehicules:donnees': donnees, identite: IDENTITE }, ECRITURES);
    };
    var cas = function(nom, id, donnees, exige, plus){ return { nom: nom, id: id, reponses: Object.assign(avec(donnees), plus || {}), exige: exige }; };
    return [
      cas('registre garni (12 déplacements, plusieurs pages)', '', GARNI, ['data-dep="dep01"', 'id="d-ok"', 'id="f-veh"']),
      cas('déplacement ouvert en modification', 'deplacement-modifier', GARNI, ['id="d-annuler"']),
      cas('véhicules (dont un retiré)', 'vehicules', GARNI, ['data-odo-enr="veh_civic"', 'data-sup-veh="veh_corolla"']),
      cas('boîte d’inscription d’un véhicule', 'vehicule-nouveau', GARNI, ['id="v-ok"', 'id="v-nom"']),
      cas('changements de véhicule', 'changements', GARNI, ['id="c-ok"', 'id="c-anc"']),
      cas('dépenses du véhicule (une non rattachée)', 'depenses', GARNI, ['data-act="ouvrir-depenses"']),
      cas('bilan fiscal garni', 'bilan', GARNI, ['class="bilan"', 'class="manque"']),
      cas('odomètre incomplet — bilan', 'bilan', SANS_ODO, ['class="manque"']),
      cas('odomètre incomplet — véhicules', 'vehicules', SANS_ODO, ['data-odo="veh_soul"']),
      cas('odomètre incomplet — dépenses', 'depenses', SANS_ODO, ['class="pill att"']),
      cas('odomètre incomplet — registre', '', SANS_ODO, ['id="d-ok"']),
      cas('aucun véhicule — registre', '', VIDE, ['data-act="veh-nouveau"']),
      cas('aucun véhicule — véhicules', 'vehicules', VIDE, ['data-act="veh-nouveau"']),
      cas('aucun véhicule — changements', 'changements', VIDE, ['data-act="veh-nouveau"']),
      cas('aucun véhicule — dépenses', 'depenses', VIDE, ['data-act="ouvrir-depenses"']),
      cas('aucun véhicule — bilan', 'bilan', VIDE, ['data-act="veh-nouveau"']),
      cas('aucun véhicule — boîte ouverte', 'vehicule-nouveau', VIDE, ['id="v-ok"']),
      cas('lecture seule — registre', '', LECTURE, ['class="avis"']),
      cas('lecture seule — véhicules', 'vehicules', LECTURE, ['class="avis"']),
      cas('lecture seule — changements', 'changements', LECTURE, ['class="avis"']),
      // ── La DPA ──
      cas('tableau DPA ouvert (Corolla vendue : onze années, perte finale)', 'dpa-tableau', GARNI, ['id="dpa-voile"', 'id="dpa-fermer"']),
      cas('bilan — vue DPA garnie (10.1 plafonnée, 10, perte finale)', 'bilan-dpa', GARNI, ['data-bvue="dpa"', 'ligne 9270']),
      cas('boîte — véhicule vendu (prix de vente)', 'vehicule-modifier', GARNI, ['id="v-pv"', 'id="v-classe"']),
      cas('DPA — demandée réduite, plafond à confirmer, coût manquant, location', 'vehicules', DPA_ETATS, ['data-dpa-max="veh_civic"', 'data-dpa="veh_m3"']),
      cas('DPA — bilan, vue DPA des états', 'bilan-dpa', DPA_ETATS, ['class="manque"']),
      cas('DPA — bilan général des états', 'bilan', DPA_ETATS, ['ligne 9936']),
      cas('boîte — véhicule en location', 'vehicule-modifier', DPA_ETATS, ['id="v-mode"']),
      cas('DPA — tableau, plafond à confirmer', 'dpa-tableau', DPA_ETATS, ['id="dpa-voile"']),
      cas('DPA — lecture seule', 'vehicules', Object.assign({}, DPA_ETATS, { peutAjouter: false, peutModifier: false, peutSupprimer: false }), ['data-dpa-tab="veh_civic"']),
      // ── Les marques et modèles ──
      cas('boîte — liste de base seulement (aucune année à jour)', 'vehicule-nouveau', VIDE, ['id="v-marque-l"', 'id="v-modele-l"', 'id="v-cat"']),
      cas('boîte — catalogue NHTSA 2026 (EV3, nouveau modèle)', 'vehicule-modifier', AVEC_EV3, ['value="EV3" selected', 'value="Rivian"']),
      cas('boîte — modèle hors liste (« Autre… » rempli)', 'vehicule-modifier', AVEC_AUTRE, ['id="v-modele"', 'GR Corolla Morizo']),
      cas('boîte — marque hors liste (« Autre… » rempli)', 'vehicule-modifier', AVEC_MARQUE_AUTRE, ['id="v-marque"', 'Niva Legend']),
      cas('mise à jour de la liste — verdict', 'catalogue-maj', GARNI, ['marques pour'],
        { 'vehicules:catalogue': { ok: true, annee: 2026, marques: 37, modeles: 612, echecs: ['Polestar', 'MINI'] } }),
      cas('mise à jour de la liste — NHTSA injoignable', 'catalogue-maj', GARNI, ['injoignable'],
        { 'vehicules:catalogue': { ok: false, motif: 'reseau' } }),
      // ── L odometre calcule, et les tableaux B / C ──
      cas('registre — départ proposé (dernier odomètre du véhicule)', '', GARNI, ['n auto"', 'value="49852"']),
      cas('registre — arrivée calculée depuis les km (aller-retour)', 'deplacement-km', GARNI, ['value="49900"', '× 2']),
      cas('tableaux B et C — bilan général (prix de détail manquant)', 'bilan', TAB_BC, ['data-bvue="plafonds"', 'class="manque"']),
      cas('tableaux B et C — vue Plafonds B / C', 'bilan-plafonds', TAB_BC, ['Tableau B', 'Tableau C', 'prix de détail suggéré manquant']),
      cas('tableaux B et C — dépenses plafonnées', 'depenses', TAB_BC, ['plafonné']),
      cas('boîte — voiture louée (prix de détail suggéré)', 'vehicule-modifier', TAB_BC, ['id="v-pds"']),
      cas('année fermée automatiquement — véhicules', 'vehicules', AUTO_2025, ['auto · 31 déc.']),
      cas('année fermée automatiquement — bilan', 'bilan', AUTO_2025, ['clôture automatique']),
      { nom: 'module des dépenses absent', id: '', reponses: { 'vehicules:donnees': { ok: false, motif: 'module_depenses' }, identite: IDENTITE } },
    ];
  })(),

  // ── RAPPELS (2026-10-02) ───────────────────────────────────────────────────
  // ⚠ FORMES DE `rappelsDonnees` (assets/js/pont.js) ; fréquences, modules et
  // rappels proposés recopiés mot pour mot de assets/js/rappels.js (FREQUENCES,
  // MODULES, MODELES) — src/vocabulaire-site.js les traduit à l'affichage.
  // Le jour du jeu : 2026-10-02.
  // ── ATELIER DE CRÉATION (2026-10-16) ─────────────────────────────────────
  // ⚠ FORME RÉELLE : ces réponses sont PRODUITES par le moteur du site
  // (assets/js/atelier.js, cœurs modeleEcrireCoeur / apercuCoeur), pas écrites à la main.
  'atelier.js': (function(){
    var D = {"ok":true,"modeles":[{"id":"atl_essai1","nom":"Robe droite Lin","ref":"","categorie":"robes","etat":"pret","base":"robe","options":{"encolure":"ronde","manche":"sans","longueur":58},"tailleBase":"M","tailles":["XS","S","M","L","XL"],"tableau":{"XS":{"poitrine":80,"taille":62,"hanches":88,"longDos":40,"carrure":34,"hautPoitrine":24,"cou":34,"tourBras":25,"longBras":58,"montant":25,"entrejambe":76},"S":{"poitrine":86,"taille":68,"hanches":94,"longDos":41,"carrure":35,"hautPoitrine":25,"cou":35,"tourBras":27,"longBras":59,"montant":26,"entrejambe":77},"M":{"poitrine":92,"taille":74,"hanches":100,"longDos":42,"carrure":36,"hautPoitrine":26,"cou":36,"tourBras":29,"longBras":60,"montant":27,"entrejambe":78},"L":{"poitrine":98,"taille":80,"hanches":106,"longDos":43,"carrure":37,"hautPoitrine":27,"cou":37,"tourBras":31,"longBras":61,"montant":28,"entrejambe":79},"XL":{"poitrine":104,"taille":86,"hanches":112,"longDos":44,"carrure":38,"hautPoitrine":28,"cou":38,"tourBras":33,"longBras":62,"montant":29,"entrejambe":80}},"aisances":{"poitrine":6,"taille":4,"hanches":4},"pieces":[{"id":"devant","nom":"Devant","qte":1,"tissu":"principal","couture":1,"ourlet":3,"aupli":true,"contour":[{"x":0,"y":8},{"x":6.5,"y":0,"c1":{"x":3.9,"y":8},"c2":{"x":6.5,"y":3.6}},{"x":19,"y":4.5},{"x":25,"y":20.7,"c1":{"x":18.2,"y":11.39},"c2":{"x":19.9,"y":20.7}},{"x":22.5,"y":42},{"x":26.5,"y":62,"c1":{"x":23.7,"y":50},"c2":{"x":26.5,"y":56}},{"x":26.5,"y":100},{"x":0,"y":100}],"pinces":[{"sommet":{"x":9.2,"y":28},"gauche":{"x":7.95,"y":42},"droite":{"x":10.45,"y":42},"bas":{"x":9.2,"y":56}}],"crans":[{"x":25,"y":20.69},{"x":22.5,"y":42},{"x":18,"y":12.42}],"droitFil":{"a":{"x":14.58,"y":34},"b":{"x":14.58,"y":62}},"pli":{"a":{"x":0,"y":8},"b":{"x":0,"y":100}},"mesures":{"emmanchure":18.93,"cote":41.88}},{"id":"dos","nom":"Dos","qte":2,"tissu":"principal","couture":1,"ourlet":3,"aupli":false,"contour":[{"x":0,"y":2},{"x":6.5,"y":0,"c1":{"x":3.9,"y":2},"c2":{"x":6.5,"y":0.9}},{"x":19,"y":4},{"x":24,"y":20.7,"c1":{"x":18.2,"y":11.39},"c2":{"x":19.75,"y":20.7}},{"x":21.5,"y":42},{"x":25.5,"y":62,"c1":{"x":22.7,"y":50},"c2":{"x":25.5,"y":56}},{"x":25.5,"y":100},{"x":0,"y":100}],"pinces":[{"sommet":{"x":10.8,"y":18.7},"gauche":{"x":9.55,"y":42},"droite":{"x":12.05,"y":42},"bas":{"x":10.8,"y":56}}],"crans":[{"x":24,"y":20.69},{"x":21.5,"y":42},{"x":16.5,"y":11.39}],"droitFil":{"a":{"x":14.03,"y":34},"b":{"x":14.03,"y":62}},"pli":{"a":{"x":0,"y":2},"b":{"x":0,"y":100}},"mesures":{"emmanchure":18.81,"cote":41.88}}],"produitId":"","notes":"Lin lavé 180 g","version":2,"versions":[{"n":1,"date":"2026-10-14T15:00:00.000Z","note":"généré (robe droite)"},{"n":2,"date":"2026-10-14T15:00:00.000Z","note":"encolure abaissée 1 cm"}],"createdAt":"2026-09-28T15:00:00.000Z","updatedAt":"2026-10-14T15:00:00.000Z","tissu":{"metres":0.99,"laize":140},"vignette":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"-28.5 -2 57 104\" preserveAspectRatio=\"xMidYMid meet\" aria-hidden=\"true\"><path d=\"M0 8 C3.9 8 6.5 3.6 6.5 0 L19 4.5 C18.2 11.39 19.9 20.7 25 20.7 L22.5 42 C23.7 50 26.5 56 26.5 62 L26.5 100 L0 100 L-26.5 100 L-26.5 62 C-26.5 56 -23.7 50 -22.5 42 L-25 20.7 C-19.9 20.7 -18.2 11.39 -19 4.5 L-6.5 0 C-6.5 3.6 -3.9 8 0 8 L0 8 Z\" fill=\"#FFFFFF\" stroke=\"#1C1B18\" stroke-width=\"0.18\" stroke-linejoin=\"round\"/><path d=\"M7.95 42 L9.2 28 L10.45 42\" fill=\"none\" stroke=\"#1C1B18\" stroke-width=\"0.1\"/><path d=\"M-7.95 42 L-9.2 28 L-10.45 42\" fill=\"none\" stroke=\"#1C1B18\" stroke-width=\"0.1\"/><path d=\"M-26.5 98.4 L26.5 98.4\" fill=\"none\" stroke=\"#1C1B18\" stroke-width=\"0.1\" stroke-dasharray=\"0.45 0.3\"/><path d=\"M0.05 8.7 L0.81 8.64 L1.59 8.48 L2.33 8.21 L3.02 7.86 L3.66 7.43 L4.25 6.93 L4.79 6.37 L5.28 5.76 L5.71 5.12 L6.1 4.43 L6.42 3.72 L6.7 2.99 L6.91 2.24 L7.07 1.49 L7.17 0.74 L7.2 0.03\" fill=\"none\" stroke=\"#1C1B18\" stroke-width=\"0.1\" stroke-dasharray=\"0.45 0.3\"/><path d=\"M-0.05 8.7 L-0.81 8.64 L-1.59 8.48 L-2.33 8.21 L-3.02 7.86 L-3.66 7.43 L-4.25 6.93 L-4.79 6.37 L-5.28 5.76 L-5.71 5.12 L-6.1 4.43 L-6.42 3.72 L-6.7 2.99 L-6.91 2.24 L-7.07 1.49 L-7.17 0.74 L-7.2 0.03\" fill=\"none\" stroke=\"#1C1B18\" stroke-width=\"0.1\" stroke-dasharray=\"0.45 0.3\"/></svg>"},{"id":"atl_essai2","nom":"Chemisier col rond","ref":"HT-022","categorie":"hauts","etat":"brouillon","base":"chemisier","options":{"encolure":"ronde","manche":"longue","longueur":20},"tailleBase":"M","tailles":["S","M","L"],"tableau":{"XS":{"poitrine":80,"taille":62,"hanches":88,"longDos":40,"carrure":34,"hautPoitrine":24,"cou":34,"tourBras":25,"longBras":58,"montant":25,"entrejambe":76},"S":{"poitrine":86,"taille":68,"hanches":94,"longDos":41,"carrure":35,"hautPoitrine":25,"cou":35,"tourBras":27,"longBras":59,"montant":26,"entrejambe":77},"M":{"poitrine":92,"taille":74,"hanches":100,"longDos":42,"carrure":36,"hautPoitrine":26,"cou":36,"tourBras":29,"longBras":60,"montant":27,"entrejambe":78},"L":{"poitrine":98,"taille":80,"hanches":106,"longDos":43,"carrure":37,"hautPoitrine":27,"cou":37,"tourBras":31,"longBras":61,"montant":28,"entrejambe":79},"XL":{"poitrine":104,"taille":86,"hanches":112,"longDos":44,"carrure":38,"hautPoitrine":28,"cou":38,"tourBras":33,"longBras":62,"montant":29,"entrejambe":80}},"aisances":{"poitrine":6,"taille":4,"hanches":4},"pieces":[{"id":"devant","nom":"Devant","qte":1,"tissu":"principal","couture":1,"ourlet":3,"aupli":true,"contour":[{"x":0,"y":8},{"x":6.5,"y":0,"c1":{"x":3.9,"y":8},"c2":{"x":6.5,"y":3.6}},{"x":19,"y":4.5},{"x":26,"y":20.7,"c1":{"x":18.2,"y":11.39},"c2":{"x":20.05,"y":20.7}},{"x":22.5,"y":42},{"x":27.5,"y":62,"c1":{"x":24,"y":50},"c2":{"x":27.5,"y":56}},{"x":0,"y":62}],"pinces":[],"crans":[{"x":26,"y":20.69},{"x":22.5,"y":42},{"x":18,"y":12.42}],"droitFil":{"a":{"x":15.13,"y":34},"b":{"x":15.13,"y":58}},"pli":{"a":{"x":0,"y":8},"b":{"x":0,"y":62}},"mesures":{"emmanchure":19.57,"cote":42.26}},{"id":"dos","nom":"Dos","qte":1,"tissu":"principal","couture":1,"ourlet":3,"aupli":true,"contour":[{"x":0,"y":2},{"x":6.5,"y":0,"c1":{"x":3.9,"y":2},"c2":{"x":6.5,"y":0.9}},{"x":19,"y":4},{"x":25,"y":20.7,"c1":{"x":18.2,"y":11.39},"c2":{"x":19.9,"y":20.7}},{"x":21.5,"y":42},{"x":26.5,"y":62,"c1":{"x":23,"y":50},"c2":{"x":26.5,"y":56}},{"x":0,"y":62}],"pinces":[],"crans":[{"x":25,"y":20.69},{"x":21.5,"y":42},{"x":16.5,"y":11.39}],"droitFil":{"a":{"x":14.58,"y":34},"b":{"x":14.58,"y":58}},"pli":{"a":{"x":0,"y":2},"b":{"x":0,"y":62}},"mesures":{"emmanchure":19.42,"cote":42.26}},{"id":"manche","nom":"Manche","qte":2,"tissu":"principal","couture":1,"ourlet":3,"aupli":false,"contour":[{"x":-17,"y":10.43},{"x":0,"y":0,"c1":{"x":-9.35,"y":8.87},"c2":{"x":-7.65,"y":0}},{"x":17,"y":10.43,"c1":{"x":7.65,"y":0},"c2":{"x":9.35,"y":8.87}},{"x":12.24,"y":60},{"x":-12.24,"y":60}],"pinces":[],"crans":[{"x":0,"y":0},{"x":-10.54,"y":6.47},{"x":10.2,"y":6.26},{"x":10.88,"y":6.89}],"droitFil":{"a":{"x":0,"y":14.43},"b":{"x":0,"y":56}},"pli":null,"mesures":{"tete":40.93,"embu":1.94}}],"produitId":"","notes":"","version":1,"versions":[{"n":1,"date":"2026-10-14T15:00:00.000Z","note":"généré (chemisier)"}],"createdAt":"2026-09-28T15:00:00.000Z","updatedAt":"2026-10-14T15:00:00.000Z","tissu":{"metres":0.94,"laize":140},"vignette":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"-51 -2 102 66.58\" preserveAspectRatio=\"xMidYMid meet\" aria-hidden=\"true\"><path d=\"M19 4.5 L49 56.46 L38.4 62.58 L9.49 22.03 L19 4.5 Z\" fill=\"#FFFFFF\" stroke=\"#1C1B18\" stroke-width=\"0.18\" stroke-linejoin=\"round\"/><path d=\"M48.2 55.08 L37.6 61.2\" fill=\"none\" stroke=\"#1C1B18\" stroke-width=\"0.1\" stroke-dasharray=\"0.45 0.3\"/><path d=\"M-19 4.5 L-49 56.46 L-38.4 62.58 L-9.49 22.03 L-19 4.5 Z\" fill=\"#FFFFFF\" stroke=\"#1C1B18\" stroke-width=\"0.18\" stroke-linejoin=\"round\"/><path d=\"M-48.2 55.08 L-37.6 61.2\" fill=\"none\" stroke=\"#1C1B18\" stroke-width=\"0.1\" stroke-dasharray=\"0.45 0.3\"/><path d=\"M0 8 C3.9 8 6.5 3.6 6.5 0 L19 4.5 C18.2 11.39 20.05 20.7 26 20.7 L22.5 42 C24 50 27.5 56 27.5 62 L0 62 L-27.5 62 C-27.5 56 -24 50 -22.5 42 L-26 20.7 C-20.05 20.7 -18.2 11.39 -19 4.5 L-6.5 0 C-6.5 3.6 -3.9 8 0 8 L0 8 Z\" fill=\"#FFFFFF\" stroke=\"#1C1B18\" stroke-width=\"0.18\" stroke-linejoin=\"round\"/><path d=\"M-27.5 60.4 L27.5 60.4\" fill=\"none\" stroke=\"#1C1B18\" stroke-width=\"0.1\" stroke-dasharray=\"0.45 0.3\"/><path d=\"M0.05 8.7 L0.81 8.64 L1.59 8.48 L2.33 8.21 L3.02 7.86 L3.66 7.43 L4.25 6.93 L4.79 6.37 L5.28 5.76 L5.71 5.12 L6.1 4.43 L6.42 3.72 L6.7 2.99 L6.91 2.24 L7.07 1.49 L7.17 0.74 L7.2 0.03\" fill=\"none\" stroke=\"#1C1B18\" stroke-width=\"0.1\" stroke-dasharray=\"0.45 0.3\"/><path d=\"M-0.05 8.7 L-0.81 8.64 L-1.59 8.48 L-2.33 8.21 L-3.02 7.86 L-3.66 7.43 L-4.25 6.93 L-4.79 6.37 L-5.28 5.76 L-5.71 5.12 L-6.1 4.43 L-6.42 3.72 L-6.7 2.99 L-6.91 2.24 L-7.07 1.49 L-7.17 0.74 L-7.2 0.03\" fill=\"none\" stroke=\"#1C1B18\" stroke-width=\"0.1\" stroke-dasharray=\"0.45 0.3\"/></svg>"},{"id":"atl_essai3","nom":"Pantalon large","ref":"PA-008","categorie":"pantalons","etat":"brouillon","base":"pantalon","options":{"forme":"large","longueur":0},"tailleBase":"M","tailles":["XS","S","M","L","XL"],"tableau":{"XS":{"poitrine":80,"taille":62,"hanches":88,"longDos":40,"carrure":34,"hautPoitrine":24,"cou":34,"tourBras":25,"longBras":58,"montant":25,"entrejambe":76},"S":{"poitrine":86,"taille":68,"hanches":94,"longDos":41,"carrure":35,"hautPoitrine":25,"cou":35,"tourBras":27,"longBras":59,"montant":26,"entrejambe":77},"M":{"poitrine":92,"taille":74,"hanches":100,"longDos":42,"carrure":36,"hautPoitrine":26,"cou":36,"tourBras":29,"longBras":60,"montant":27,"entrejambe":78},"L":{"poitrine":98,"taille":80,"hanches":106,"longDos":43,"carrure":37,"hautPoitrine":27,"cou":37,"tourBras":31,"longBras":61,"montant":28,"entrejambe":79},"XL":{"poitrine":104,"taille":86,"hanches":112,"longDos":44,"carrure":38,"hautPoitrine":28,"cou":38,"tourBras":33,"longBras":62,"montant":29,"entrejambe":80}},"aisances":{"poitrine":6,"taille":4,"hanches":4},"pieces":[{"id":"devant","nom":"Devant","qte":2,"tissu":"principal","couture":1,"ourlet":3,"aupli":false,"contour":[{"x":0,"y":0},{"x":21.5,"y":0},{"x":25.5,"y":15.4},{"x":31.75,"y":28,"c1":{"x":25.5,"y":23.8},"c2":{"x":28,"y":28}},{"x":30.88,"y":67},{"x":31.88,"y":106},{"x":-0.12,"y":106},{"x":0.88,"y":67},{"x":0,"y":0,"c1":{"x":-0.5,"y":19.6},"c2":{"x":-0.4,"y":7}}],"pinces":[{"sommet":{"x":10.75,"y":9},"gauche":{"x":9.5,"y":0.1},"droite":{"x":12,"y":0.1},"bas":null}],"crans":[{"x":30.88,"y":67},{"x":0.88,"y":67},{"x":28,"y":26.6}],"droitFil":{"a":{"x":15.88,"y":32},"b":{"x":15.88,"y":100}},"pli":null,"mesures":{"fourche":15.52,"entrejambe":78.02}},{"id":"dos","nom":"Dos","qte":2,"tissu":"principal","couture":1,"ourlet":3,"aupli":false,"contour":[{"x":0,"y":0},{"x":22.5,"y":-2},{"x":26.5,"y":15.4},{"x":39,"y":28,"c1":{"x":26.5,"y":23.8},"c2":{"x":31.5,"y":28}},{"x":34.5,"y":67},{"x":35.5,"y":106},{"x":3.5,"y":106},{"x":4.5,"y":67},{"x":0,"y":0,"c1":{"x":-0.5,"y":19.6},"c2":{"x":-0.4,"y":7}}],"pinces":[{"sommet":{"x":11.25,"y":12},"gauche":{"x":10,"y":-1},"droite":{"x":12.5,"y":-1.2},"bas":null}],"crans":[{"x":34.5,"y":67},{"x":4.5,"y":67},{"x":32.75,"y":26.88},{"x":30.25,"y":25.2}],"droitFil":{"a":{"x":19.5,"y":32},"b":{"x":19.5,"y":100}},"pli":null,"mesures":{"fourche":20.18,"entrejambe":78.27}}],"produitId":"","notes":"","version":1,"versions":[{"n":1,"date":"2026-10-14T15:00:00.000Z","note":"généré (pantalon)"}],"createdAt":"2026-09-28T15:00:00.000Z","updatedAt":"2026-10-14T15:00:00.000Z","tissu":{"metres":1.34,"laize":140},"vignette":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"-35 -6 70 114\" preserveAspectRatio=\"xMidYMid meet\" aria-hidden=\"true\"><path d=\"M-27.79 0 L0 0 L0 106 L-1 106 L-1 106 L-33 106 L-33 106 C-33 106 -30.88 106 -30.88 63.6 C-30.88 31.8 -27.79 12.72 -27.79 0 L-27.79 0 Z\" fill=\"#FFFFFF\" stroke=\"#1C1B18\" stroke-width=\"0.18\" stroke-linejoin=\"round\"/><path d=\"M-33 104 L-1 104\" fill=\"none\" stroke=\"#1C1B18\" stroke-width=\"0.1\" stroke-dasharray=\"0.45 0.3\"/><path d=\"M27.79 0 L0 0 L0 106 L1 106 L1 106 L33 106 L33 106 C33 106 30.88 106 30.88 63.6 C30.88 31.8 27.79 12.72 27.79 0 L27.79 0 Z\" fill=\"#FFFFFF\" stroke=\"#1C1B18\" stroke-width=\"0.18\" stroke-linejoin=\"round\"/><path d=\"M33 104 L1 104\" fill=\"none\" stroke=\"#1C1B18\" stroke-width=\"0.1\" stroke-dasharray=\"0.45 0.3\"/><path d=\"M-27.79 -4 L27.79 -4 L27.79 0 L-27.79 0 L-27.79 -4 Z\" fill=\"#FFFFFF\" stroke=\"#1C1B18\" stroke-width=\"0.18\" stroke-linejoin=\"round\"/><path d=\"M-2.5 0 L-2.5 15 L0 17\" fill=\"none\" stroke=\"#1C1B18\" stroke-width=\"0.1\" stroke-dasharray=\"0.45 0.3\"/></svg>"}],"bases":[{"cle":"robe","nom":"Robe","famille":"haut","categorie":"robes","pieces":"devant, dos, pinces de taille","options":{"encolure":"ronde","manche":"sans","forme":"droite","longueur":58},"choix":{"encolure":"encolure","manche":"manche","forme":"formeRobe"}},{"cle":"chemisier","nom":"Chemisier","famille":"haut","categorie":"hauts","pieces":"devant, dos, manche","options":{"encolure":"ronde","manche":"longue","longueur":20},"choix":{"encolure":"encolure","manche":"manche"}},{"cle":"tshirt","nom":"T-shirt","famille":"haut","categorie":"hauts","pieces":"devant, dos, manche, bande d’encolure","options":{"encolure":"ronde","manche":"courte","longueur":22},"choix":{"encolure":"encolure","manche":"manche"}},{"cle":"chemise","nom":"Chemise","famille":"haut","categorie":"hauts","pieces":"devant (patte), dos, empiècement, manche, poignet, col, pied de col","options":{"encolure":"ronde","manche":"longue","col":"classique","longueur":24},"choix":{"manche":"manche","col":"col"}},{"cle":"debardeur","nom":"Débardeur","famille":"haut","categorie":"hauts","pieces":"devant, dos, biais","options":{"encolure":"ronde","manche":"sans","longueur":22},"choix":{"encolure":"encolure"}},{"cle":"sweat","nom":"Sweat","famille":"haut","categorie":"hauts","pieces":"devant, dos, manche, bord-côte, poignets, capuche","options":{"encolure":"ronde","manche":"longue","capuche":"non","longueur":20},"choix":{"manche":"manche","capuche":"ouiNon"}},{"cle":"jupe","nom":"Jupe","famille":"jupe","categorie":"jupes","pieces":"devant, dos, pinces","options":{"forme":"droite","longueur":58},"choix":{"forme":"formeJupe"}},{"cle":"pantalon","nom":"Pantalon","famille":"bas","categorie":"pantalons","pieces":"devant, dos","options":{"forme":"droit","longueur":0},"choix":{"forme":"formePantalon"}},{"cle":"jean","nom":"Jean","famille":"bas","categorie":"pantalons","pieces":"devant, dos, empiècement, ceinture, poches, garde-poches, patte","options":{"forme":"droit","longueur":0},"choix":{"forme":"formePantalon"}},{"cle":"short","nom":"Short","famille":"bas","categorie":"pantalons","pieces":"devant, dos, ceinture","options":{"longueur":12},"choix":{}},{"cle":"legging","nom":"Legging","famille":"bas","categorie":"pantalons","pieces":"devant, dos, ceinture élastique","options":{"longueur":0},"choix":{}},{"cle":"culotte","nom":"Culotte","famille":"lingerie","categorie":"lingerie","pieces":"devant, dos, fond","options":{"forme":"classique"},"choix":{"forme":"formeCulotte"}},{"cle":"brassiere","nom":"Brassière","famille":"lingerie","categorie":"lingerie","pieces":"bonnets, bande, bretelles","options":{},"choix":{}},{"cle":"casquette","nom":"Casquette","famille":"tete","categorie":"accessoires","pieces":"6 panneaux, visière, renfort, bande","options":{},"choix":{}},{"cle":"bob","nom":"Bob","famille":"tete","categorie":"accessoires","pieces":"calotte, côtés, bord","options":{"longueur":6},"choix":{}},{"cle":"tuque","nom":"Tuque","famille":"tete","categorie":"accessoires","pieces":"4 fuseaux, revers","options":{"revers":"oui","longueur":21},"choix":{"revers":"ouiNon"}}],"categories":[{"cle":"robes","nom":"Robes"},{"cle":"hauts","nom":"Hauts"},{"cle":"pantalons","nom":"Pantalons"},{"cle":"jupes","nom":"Jupes"},{"cle":"manteaux","nom":"Manteaux"},{"cle":"lingerie","nom":"Lingerie"},{"cle":"accessoires","nom":"Accessoires"},{"cle":"motifs","nom":"Motifs"}],"etats":[{"cle":"brouillon","nom":"Brouillon"},{"cle":"pret","nom":"Prêt à couper"},{"cle":"archive","nom":"Archivé"}],"options":{"encolure":[{"cle":"ronde","nom":"Ronde"},{"cle":"v","nom":"En V"},{"cle":"bateau","nom":"Bateau"}],"manche":[{"cle":"sans","nom":"Sans manche"},{"cle":"courte","nom":"Courte"},{"cle":"longue","nom":"Longue"}],"formeJupe":[{"cle":"droite","nom":"Droite"},{"cle":"crayon","nom":"Crayon"},{"cle":"evasee","nom":"Évasée"}],"formePantalon":[{"cle":"droit","nom":"Droit"},{"cle":"large","nom":"Large"},{"cle":"fusele","nom":"Fuselé"}],"formeRobe":[{"cle":"droite","nom":"Droite"},{"cle":"trapeze","nom":"Trapèze"}],"col":[{"cle":"classique","nom":"Classique"},{"cle":"mao","nom":"Mao"}],"ouiNon":[{"cle":"non","nom":"Non"},{"cle":"oui","nom":"Oui"}],"formeCulotte":[{"cle":"classique","nom":"Classique"},{"cle":"haute","nom":"Taille haute"},{"cle":"hipster","nom":"Hipster"}]},"mesures":[{"cle":"poitrine","nom":"Tour de poitrine"},{"cle":"taille","nom":"Tour de taille"},{"cle":"hanches","nom":"Tour de hanches"},{"cle":"longDos","nom":"Longueur taille-dos"},{"cle":"carrure","nom":"Carrure dos"},{"cle":"hautPoitrine","nom":"Hauteur de poitrine"},{"cle":"cou","nom":"Tour de cou"},{"cle":"tourBras","nom":"Tour de bras"},{"cle":"longBras","nom":"Longueur de bras"},{"cle":"montant","nom":"Hauteur de montant"},{"cle":"entrejambe","nom":"Longueur d’entrejambe"},{"cle":"sousPoitrine","nom":"Tour de dessous de poitrine"},{"cle":"tete","nom":"Tour de tête"}],"tailles":["XS","S","M","L","XL"],"standard":{"XS":{"poitrine":80,"taille":62,"hanches":88,"longDos":40,"carrure":34,"hautPoitrine":24,"cou":34,"tourBras":25,"longBras":58,"montant":25,"entrejambe":76,"sousPoitrine":68,"tete":54},"S":{"poitrine":86,"taille":68,"hanches":94,"longDos":41,"carrure":35,"hautPoitrine":25,"cou":35,"tourBras":27,"longBras":59,"montant":26,"entrejambe":77,"sousPoitrine":73,"tete":55},"M":{"poitrine":92,"taille":74,"hanches":100,"longDos":42,"carrure":36,"hautPoitrine":26,"cou":36,"tourBras":29,"longBras":60,"montant":27,"entrejambe":78,"sousPoitrine":78,"tete":56},"L":{"poitrine":98,"taille":80,"hanches":106,"longDos":43,"carrure":37,"hautPoitrine":27,"cou":37,"tourBras":31,"longBras":61,"montant":28,"entrejambe":79,"sousPoitrine":83,"tete":57},"XL":{"poitrine":104,"taille":86,"hanches":112,"longDos":44,"carrure":38,"hautPoitrine":28,"cou":38,"tourBras":33,"longBras":62,"montant":29,"entrejambe":80,"sousPoitrine":88,"tete":58}},"aisances":{"poitrine":6,"taille":4,"hanches":4},"produits":[{"id":"prod_0011","nom":"Robe ZENXAS"},{"id":"prod_0012","nom":"Pantalon Yaolin"}],"peutAjouter":true,"peutModifier":true,"peutSupprimer":true};
    var AP = {"ok":true,"base":"robe","taille":"M","pieces":[{"id":"devant","nom":"Devant","qte":1,"tissu":"principal","couture":1,"ourlet":3,"aupli":true,"contour":[{"x":0,"y":8},{"x":6.5,"y":0,"c1":{"x":3.9,"y":8},"c2":{"x":6.5,"y":3.6}},{"x":19,"y":4.5},{"x":25,"y":20.7,"c1":{"x":18.2,"y":11.39},"c2":{"x":19.9,"y":20.7}},{"x":22.5,"y":42},{"x":26.5,"y":62,"c1":{"x":23.7,"y":50},"c2":{"x":26.5,"y":56}},{"x":26.5,"y":100},{"x":0,"y":100}],"pinces":[{"sommet":{"x":9.2,"y":28},"gauche":{"x":7.95,"y":42},"droite":{"x":10.45,"y":42},"bas":{"x":9.2,"y":56}}],"crans":[{"x":25,"y":20.69},{"x":22.5,"y":42},{"x":18,"y":12.42}],"droitFil":{"a":{"x":14.58,"y":34},"b":{"x":14.58,"y":62}},"pli":{"a":{"x":0,"y":8},"b":{"x":0,"y":100}},"mesures":{"emmanchure":18.93,"cote":41.88}},{"id":"dos","nom":"Dos","qte":2,"tissu":"principal","couture":1,"ourlet":3,"aupli":false,"contour":[{"x":0,"y":2},{"x":6.5,"y":0,"c1":{"x":3.9,"y":2},"c2":{"x":6.5,"y":0.9}},{"x":19,"y":4},{"x":24,"y":20.7,"c1":{"x":18.2,"y":11.39},"c2":{"x":19.75,"y":20.7}},{"x":21.5,"y":42},{"x":25.5,"y":62,"c1":{"x":22.7,"y":50},"c2":{"x":25.5,"y":56}},{"x":25.5,"y":100},{"x":0,"y":100}],"pinces":[{"sommet":{"x":10.8,"y":18.7},"gauche":{"x":9.55,"y":42},"droite":{"x":12.05,"y":42},"bas":{"x":10.8,"y":56}}],"crans":[{"x":24,"y":20.69},{"x":21.5,"y":42},{"x":16.5,"y":11.39}],"droitFil":{"a":{"x":14.03,"y":34},"b":{"x":14.03,"y":62}},"pli":{"a":{"x":0,"y":2},"b":{"x":0,"y":100}},"mesures":{"emmanchure":18.81,"cote":41.88}}],"tissu":{"metres":0.99,"laize":140},"tailles":{"XS":[{"id":"devant","nom":"Devant","qte":1,"tissu":"principal","couture":1,"ourlet":3,"aupli":true,"contour":[{"x":0,"y":7.67},{"x":6.17,"y":0,"c1":{"x":3.7,"y":7.67},"c2":{"x":6.17,"y":3.45}},{"x":18,"y":4.5},{"x":22,"y":19.5,"c1":{"x":17.2,"y":10.73},"c2":{"x":18.6,"y":19.5}},{"x":19.5,"y":40},{"x":23.5,"y":60,"c1":{"x":20.7,"y":48},"c2":{"x":23.5,"y":54}},{"x":23.5,"y":98},{"x":0,"y":98}],"pinces":[{"sommet":{"x":8,"y":26},"gauche":{"x":6.75,"y":40},"droite":{"x":9.25,"y":40},"bas":{"x":8,"y":54}}],"crans":[{"x":22,"y":19.49},{"x":19.5,"y":40},{"x":17,"y":11.7}],"droitFil":{"a":{"x":12.93,"y":32},"b":{"x":12.93,"y":60}},"pli":{"a":{"x":0,"y":7.67},"b":{"x":0,"y":98}},"mesures":{"emmanchure":16.6,"cote":41.09}},{"id":"dos","nom":"Dos","qte":2,"tissu":"principal","couture":1,"ourlet":3,"aupli":false,"contour":[{"x":0,"y":2},{"x":6.17,"y":0,"c1":{"x":3.7,"y":2},"c2":{"x":6.17,"y":0.9}},{"x":18,"y":4},{"x":21,"y":19.5,"c1":{"x":17.2,"y":10.73},"c2":{"x":18.45,"y":19.5}},{"x":18.5,"y":40},{"x":22.5,"y":60,"c1":{"x":19.7,"y":48},"c2":{"x":22.5,"y":54}},{"x":22.5,"y":98},{"x":0,"y":98}],"pinces":[{"sommet":{"x":9.45,"y":17.5},"gauche":{"x":8.2,"y":40},"droite":{"x":10.7,"y":40},"bas":{"x":9.45,"y":54}}],"crans":[{"x":21,"y":19.49},{"x":18.5,"y":40},{"x":15.5,"y":10.73}],"droitFil":{"a":{"x":12.38,"y":32},"b":{"x":12.38,"y":60}},"pli":{"a":{"x":0,"y":2},"b":{"x":0,"y":98}},"mesures":{"emmanchure":16.56,"cote":41.09}}],"S":[{"id":"devant","nom":"Devant","qte":1,"tissu":"principal","couture":1,"ourlet":3,"aupli":true,"contour":[{"x":0,"y":7.83},{"x":6.33,"y":0,"c1":{"x":3.8,"y":7.83},"c2":{"x":6.33,"y":3.53}},{"x":18.5,"y":4.5},{"x":23.5,"y":20.1,"c1":{"x":17.7,"y":11.06},"c2":{"x":19.25,"y":20.1}},{"x":21,"y":41},{"x":25,"y":61,"c1":{"x":22.2,"y":49},"c2":{"x":25,"y":55}},{"x":25,"y":99},{"x":0,"y":99}],"pinces":[{"sommet":{"x":8.6,"y":27},"gauche":{"x":7.35,"y":41},"droite":{"x":9.85,"y":41},"bas":{"x":8.6,"y":55}}],"crans":[{"x":23.5,"y":20.09},{"x":21,"y":41},{"x":17.5,"y":12.06}],"droitFil":{"a":{"x":13.75,"y":33},"b":{"x":13.75,"y":61}},"pli":{"a":{"x":0,"y":7.83},"b":{"x":0,"y":99}},"mesures":{"emmanchure":17.75,"cote":41.49}},{"id":"dos","nom":"Dos","qte":2,"tissu":"principal","couture":1,"ourlet":3,"aupli":false,"contour":[{"x":0,"y":2},{"x":6.33,"y":0,"c1":{"x":3.8,"y":2},"c2":{"x":6.33,"y":0.9}},{"x":18.5,"y":4},{"x":22.5,"y":20.1,"c1":{"x":17.7,"y":11.06},"c2":{"x":19.1,"y":20.1}},{"x":20,"y":41},{"x":24,"y":61,"c1":{"x":21.2,"y":49},"c2":{"x":24,"y":55}},{"x":24,"y":99},{"x":0,"y":99}],"pinces":[{"sommet":{"x":10.13,"y":18.1},"gauche":{"x":8.88,"y":41},"droite":{"x":11.38,"y":41},"bas":{"x":10.13,"y":55}}],"crans":[{"x":22.5,"y":20.09},{"x":20,"y":41},{"x":16,"y":11.06}],"droitFil":{"a":{"x":13.2,"y":33},"b":{"x":13.2,"y":61}},"pli":{"a":{"x":0,"y":2},"b":{"x":0,"y":99}},"mesures":{"emmanchure":17.67,"cote":41.49}}],"M":[{"id":"devant","nom":"Devant","qte":1,"tissu":"principal","couture":1,"ourlet":3,"aupli":true,"contour":[{"x":0,"y":8},{"x":6.5,"y":0,"c1":{"x":3.9,"y":8},"c2":{"x":6.5,"y":3.6}},{"x":19,"y":4.5},{"x":25,"y":20.7,"c1":{"x":18.2,"y":11.39},"c2":{"x":19.9,"y":20.7}},{"x":22.5,"y":42},{"x":26.5,"y":62,"c1":{"x":23.7,"y":50},"c2":{"x":26.5,"y":56}},{"x":26.5,"y":100},{"x":0,"y":100}],"pinces":[{"sommet":{"x":9.2,"y":28},"gauche":{"x":7.95,"y":42},"droite":{"x":10.45,"y":42},"bas":{"x":9.2,"y":56}}],"crans":[{"x":25,"y":20.69},{"x":22.5,"y":42},{"x":18,"y":12.42}],"droitFil":{"a":{"x":14.58,"y":34},"b":{"x":14.58,"y":62}},"pli":{"a":{"x":0,"y":8},"b":{"x":0,"y":100}},"mesures":{"emmanchure":18.93,"cote":41.88}},{"id":"dos","nom":"Dos","qte":2,"tissu":"principal","couture":1,"ourlet":3,"aupli":false,"contour":[{"x":0,"y":2},{"x":6.5,"y":0,"c1":{"x":3.9,"y":2},"c2":{"x":6.5,"y":0.9}},{"x":19,"y":4},{"x":24,"y":20.7,"c1":{"x":18.2,"y":11.39},"c2":{"x":19.75,"y":20.7}},{"x":21.5,"y":42},{"x":25.5,"y":62,"c1":{"x":22.7,"y":50},"c2":{"x":25.5,"y":56}},{"x":25.5,"y":100},{"x":0,"y":100}],"pinces":[{"sommet":{"x":10.8,"y":18.7},"gauche":{"x":9.55,"y":42},"droite":{"x":12.05,"y":42},"bas":{"x":10.8,"y":56}}],"crans":[{"x":24,"y":20.69},{"x":21.5,"y":42},{"x":16.5,"y":11.39}],"droitFil":{"a":{"x":14.03,"y":34},"b":{"x":14.03,"y":62}},"pli":{"a":{"x":0,"y":2},"b":{"x":0,"y":100}},"mesures":{"emmanchure":18.81,"cote":41.88}}],"L":[{"id":"devant","nom":"Devant","qte":1,"tissu":"principal","couture":1,"ourlet":3,"aupli":true,"contour":[{"x":0,"y":8.17},{"x":6.67,"y":0,"c1":{"x":4,"y":8.17},"c2":{"x":6.67,"y":3.68}},{"x":19.5,"y":4.5},{"x":26.5,"y":21.3,"c1":{"x":18.7,"y":11.72},"c2":{"x":20.55,"y":21.3}},{"x":24,"y":43},{"x":28,"y":63,"c1":{"x":25.2,"y":51},"c2":{"x":28,"y":57}},{"x":28,"y":101},{"x":0,"y":101}],"pinces":[{"sommet":{"x":9.8,"y":29},"gauche":{"x":8.55,"y":43},"droite":{"x":11.05,"y":43},"bas":{"x":9.8,"y":57}}],"crans":[{"x":26.5,"y":21.29},{"x":24,"y":43},{"x":18.5,"y":12.78}],"droitFil":{"a":{"x":15.4,"y":35},"b":{"x":15.4,"y":63}},"pli":{"a":{"x":0,"y":8.17},"b":{"x":0,"y":101}},"mesures":{"emmanchure":20.13,"cote":42.28}},{"id":"dos","nom":"Dos","qte":2,"tissu":"principal","couture":1,"ourlet":3,"aupli":false,"contour":[{"x":0,"y":2},{"x":6.67,"y":0,"c1":{"x":4,"y":2},"c2":{"x":6.67,"y":0.9}},{"x":19.5,"y":4},{"x":25.5,"y":21.3,"c1":{"x":18.7,"y":11.72},"c2":{"x":20.4,"y":21.3}},{"x":23,"y":43},{"x":27,"y":63,"c1":{"x":24.2,"y":51},"c2":{"x":27,"y":57}},{"x":27,"y":101},{"x":0,"y":101}],"pinces":[{"sommet":{"x":11.48,"y":19.3},"gauche":{"x":10.23,"y":43},"droite":{"x":12.73,"y":43},"bas":{"x":11.48,"y":57}}],"crans":[{"x":25.5,"y":21.29},{"x":23,"y":43},{"x":17,"y":11.72}],"droitFil":{"a":{"x":14.85,"y":35},"b":{"x":14.85,"y":63}},"pli":{"a":{"x":0,"y":2},"b":{"x":0,"y":101}},"mesures":{"emmanchure":19.98,"cote":42.28}}],"XL":[{"id":"devant","nom":"Devant","qte":1,"tissu":"principal","couture":1,"ourlet":3,"aupli":true,"contour":[{"x":0,"y":8.33},{"x":6.83,"y":0,"c1":{"x":4.1,"y":8.33},"c2":{"x":6.83,"y":3.75}},{"x":20,"y":4.5},{"x":28,"y":21.9,"c1":{"x":19.2,"y":12.05},"c2":{"x":21.2,"y":21.9}},{"x":25.5,"y":44},{"x":29.5,"y":64,"c1":{"x":26.7,"y":52},"c2":{"x":29.5,"y":58}},{"x":29.5,"y":102},{"x":0,"y":102}],"pinces":[{"sommet":{"x":10.4,"y":30},"gauche":{"x":9.15,"y":44},"droite":{"x":11.65,"y":44},"bas":{"x":10.4,"y":58}}],"crans":[{"x":28,"y":21.89},{"x":25.5,"y":44},{"x":19,"y":13.14}],"droitFil":{"a":{"x":16.23,"y":36},"b":{"x":16.23,"y":64}},"pli":{"a":{"x":0,"y":8.33},"b":{"x":0,"y":102}},"mesures":{"emmanchure":21.34,"cote":42.68}},{"id":"dos","nom":"Dos","qte":2,"tissu":"principal","couture":1,"ourlet":3,"aupli":false,"contour":[{"x":0,"y":2},{"x":6.83,"y":0,"c1":{"x":4.1,"y":2},"c2":{"x":6.83,"y":0.9}},{"x":20,"y":4},{"x":27,"y":21.9,"c1":{"x":19.2,"y":12.05},"c2":{"x":21.05,"y":21.9}},{"x":24.5,"y":44},{"x":28.5,"y":64,"c1":{"x":25.7,"y":52},"c2":{"x":28.5,"y":58}},{"x":28.5,"y":102},{"x":0,"y":102}],"pinces":[{"sommet":{"x":12.15,"y":19.9},"gauche":{"x":10.9,"y":44},"droite":{"x":13.4,"y":44},"bas":{"x":12.15,"y":58}}],"crans":[{"x":27,"y":21.89},{"x":24.5,"y":44},{"x":17.5,"y":12.05}],"droitFil":{"a":{"x":15.68,"y":36},"b":{"x":15.68,"y":64}},"pli":{"a":{"x":0,"y":2},"b":{"x":0,"y":102}},"mesures":{"emmanchure":21.17,"cote":42.68}}]}};
    // atelier:analyser (éditeur de patron, lot 2) : produite par Atelier.analyserCoeur sur les pièces de atl_essai1.
    var AN = {"assemblages":[{"a":{"p":"devant","k":"n3"},"b":{"p":"dos","k":"n3"},"la":13.29,"lb":13.12,"ecart":-0.16},{"a":{"p":"devant","k":"n5"},"b":{"p":"dos","k":"n5"},"la":21.45,"lb":21.45,"ecart":0},{"a":{"p":"devant","k":"n6"},"b":{"p":"dos","k":"n6"},"la":20.44,"lb":20.44,"ecart":0},{"a":{"p":"devant","k":"n7"},"b":{"p":"dos","k":"n7"},"la":38,"lb":38,"ecart":0}],"ok":true,"pieces":[{"id":"devant","coupe":[{"x":0.58,"y":6.96},{"x":1.12,"y":6.84},{"x":1.65,"y":6.65},{"x":2.15,"y":6.39},{"x":2.63,"y":6.07},{"x":3.09,"y":5.69},{"x":3.51,"y":5.25},{"x":3.91,"y":4.76},{"x":4.26,"y":4.23},{"x":4.58,"y":3.66},{"x":4.85,"y":3.07},{"x":5.08,"y":2.45},{"x":5.26,"y":1.83},{"x":5.39,"y":1.21},{"x":5.47,"y":0.6},{"x":5.56,"y":-1.4},{"x":20.07,"y":3.82},{"x":19.88,"y":5.89},{"x":19.82,"y":7.2},{"x":19.82,"y":8.53},{"x":19.88,"y":9.87},{"x":20,"y":11.19},{"x":20.19,"y":12.48},{"x":20.44,"y":13.72},{"x":20.74,"y":14.89},{"x":21.12,"y":15.97},{"x":21.54,"y":16.94},{"x":22.02,"y":17.78},{"x":22.55,"y":18.47},{"x":23.11,"y":19.01},{"x":23.69,"y":19.39},{"x":24.32,"y":19.61},{"x":26.11,"y":19.82},{"x":23.51,"y":41.98},{"x":23.73,"y":43.3},{"x":24,"y":44.71},{"x":24.29,"y":46.08},{"x":24.6,"y":47.42},{"x":24.93,"y":48.73},{"x":25.26,"y":50.01},{"x":25.59,"y":51.26},{"x":25.92,"y":52.5},{"x":26.23,"y":53.71},{"x":26.52,"y":54.92},{"x":26.79,"y":56.11},{"x":27.03,"y":57.29},{"x":27.22,"y":58.47},{"x":27.37,"y":59.64},{"x":27.47,"y":60.82},{"x":27.5,"y":61.99},{"x":27.5,"y":101},{"x":0,"y":101},{"x":0,"y":7}],"bords":[92,11.35,13.29,18.93,21.45,20.44,38,26.5],"perimetre":241.94,"aire":2344.51,"boite":{"x":0,"y":0,"l":26.5,"h":100}},{"id":"dos","coupe":[{"x":0.68,"y":0.99},{"x":1.33,"y":0.95},{"x":1.94,"y":0.9},{"x":2.51,"y":0.82},{"x":3.05,"y":0.73},{"x":3.54,"y":0.63},{"x":3.99,"y":0.52},{"x":4.39,"y":0.39},{"x":4.74,"y":0.26},{"x":5.03,"y":0.13},{"x":5.26,"y":0.01},{"x":5.43,"y":-0.11},{"x":5.52,"y":-0.19},{"x":5.54,"y":-0.21},{"x":5.51,"y":-0.15},{"x":5.71,"y":-1.3},{"x":20.07,"y":3.29},{"x":19.88,"y":5.47},{"x":19.81,"y":6.87},{"x":19.8,"y":8.27},{"x":19.84,"y":9.67},{"x":19.94,"y":11.05},{"x":20.1,"y":12.39},{"x":20.31,"y":13.67},{"x":20.58,"y":14.88},{"x":20.89,"y":15.98},{"x":21.26,"y":16.97},{"x":21.67,"y":17.83},{"x":22.12,"y":18.53},{"x":22.58,"y":19.06},{"x":23.05,"y":19.42},{"x":23.51,"y":19.62},{"x":25.11,"y":19.84},{"x":22.51,"y":41.98},{"x":22.73,"y":43.3},{"x":23,"y":44.71},{"x":23.29,"y":46.08},{"x":23.6,"y":47.42},{"x":23.93,"y":48.73},{"x":24.26,"y":50.01},{"x":24.59,"y":51.26},{"x":24.92,"y":52.5},{"x":25.23,"y":53.71},{"x":25.52,"y":54.92},{"x":25.79,"y":56.11},{"x":26.03,"y":57.29},{"x":26.22,"y":58.47},{"x":26.37,"y":59.64},{"x":26.47,"y":60.82},{"x":26.5,"y":61.99},{"x":26.5,"y":101},{"x":-1,"y":101},{"x":-1,"y":1.02}],"bords":[98,7.12,13.12,18.81,21.45,20.44,38,25.5],"perimetre":242.43,"aire":2295.75,"boite":{"x":0,"y":0,"l":25.5,"h":100}}],"tissu":{"metres":0.99,"laize":140}};
    // atelier:preparer et atelier:graduer (lot 2b) : produites par Atelier.preparerCoeur / graduerCoeur sur atl_essai1.
    var PR = {"ok":true,"pieces":[{"id":"devant","nom":"Devant","qte":1,"tissu":"principal","couture":1,"ourlet":3,"aupli":true,"contour":[{"x":0,"y":8,"k":"n1","nom":"Milieu","g":{"XS":[0,-0.33],"S":[0,-0.17],"L":[0,0.17],"XL":[0,0.33]}},{"x":6.5,"y":0,"c1":{"x":3.9,"y":8},"c2":{"x":6.5,"y":3.6},"k":"n2","nom":"Encolure","g":{"XS":[-0.33,0,-0.2,-0.33,-0.33,-0.15],"S":[-0.17,0,-0.1,-0.17,-0.17,-0.07],"L":[0.17,0,0.1,0.17,0.17,0.08],"XL":[0.33,0,0.2,0.33,0.33,0.15]}},{"x":19,"y":4.5,"k":"n3","nom":"Épaule","g":{"XS":[-1,0],"S":[-0.5,0],"L":[0.5,0],"XL":[1,0]}},{"x":25,"y":20.7,"c1":{"x":18.2,"y":11.39},"c2":{"x":19.9,"y":20.7},"k":"n4","nom":"Emmanchure","g":{"XS":[-3,-1.2,-1,-0.66,-1.3,-1.2],"S":[-1.5,-0.6,-0.5,-0.33,-0.65,-0.6],"L":[1.5,0.6,0.5,0.33,0.65,0.6],"XL":[3,1.2,1,0.66,1.3,1.2]}},{"x":22.5,"y":42,"k":"n5","nom":"Côté (taille)","g":{"XS":[-3,-2],"S":[-1.5,-1],"L":[1.5,1],"XL":[3,2]}},{"x":26.5,"y":62,"c1":{"x":23.7,"y":50},"c2":{"x":26.5,"y":56},"k":"n6","nom":"Côté (hanche)","g":{"XS":[-3,-2,-3,-2,-3,-2],"S":[-1.5,-1,-1.5,-1,-1.5,-1],"L":[1.5,1,1.5,1,1.5,1],"XL":[3,2,3,2,3,2]}},{"x":26.5,"y":100,"k":"n7","nom":"Côté (bas)","g":{"XS":[-3,-2],"S":[-1.5,-1],"L":[1.5,1],"XL":[3,2]}},{"x":0,"y":100,"k":"n8","nom":"Ourlet","g":{"XS":[0,-2],"S":[0,-1],"L":[0,1],"XL":[0,2]}}],"coutures":{},"pinces":[{"sommet":{"x":9.2,"y":28},"gauche":{"x":7.95,"y":42},"droite":{"x":10.45,"y":42},"bas":{"x":9.2,"y":56}}],"crans":[{"x":25,"y":20.69},{"x":22.5,"y":42},{"x":18,"y":12.42}],"droitFil":{"a":{"x":14.58,"y":34},"b":{"x":14.58,"y":62}},"pli":{"a":{"x":0,"y":8},"b":{"x":0,"y":100}},"mesures":{}},{"id":"dos","nom":"Dos","qte":2,"tissu":"principal","couture":1,"ourlet":3,"aupli":false,"contour":[{"x":0,"y":2,"k":"n1","nom":"Milieu","g":{"XS":[0,0],"S":[0,0],"L":[0,0],"XL":[0,0]}},{"x":6.5,"y":0,"c1":{"x":3.9,"y":2},"c2":{"x":6.5,"y":0.9},"k":"n2","nom":"Encolure","g":{"XS":[-0.33,0,-0.2,0,-0.33,0],"S":[-0.17,0,-0.1,0,-0.17,0],"L":[0.17,0,0.1,0,0.17,0],"XL":[0.33,0,0.2,0,0.33,0]}},{"x":19,"y":4,"k":"n3","nom":"Épaule","g":{"XS":[-1,0],"S":[-0.5,0],"L":[0.5,0],"XL":[1,0]}},{"x":24,"y":20.7,"c1":{"x":18.2,"y":11.39},"c2":{"x":19.75,"y":20.7},"k":"n4","nom":"Emmanchure","g":{"XS":[-3,-1.2,-1,-0.66,-1.3,-1.2],"S":[-1.5,-0.6,-0.5,-0.33,-0.65,-0.6],"L":[1.5,0.6,0.5,0.33,0.65,0.6],"XL":[3,1.2,1,0.66,1.3,1.2]}},{"x":21.5,"y":42,"k":"n5","nom":"Côté (taille)","g":{"XS":[-3,-2],"S":[-1.5,-1],"L":[1.5,1],"XL":[3,2]}},{"x":25.5,"y":62,"c1":{"x":22.7,"y":50},"c2":{"x":25.5,"y":56},"k":"n6","nom":"Côté (hanche)","g":{"XS":[-3,-2,-3,-2,-3,-2],"S":[-1.5,-1,-1.5,-1,-1.5,-1],"L":[1.5,1,1.5,1,1.5,1],"XL":[3,2,3,2,3,2]}},{"x":25.5,"y":100,"k":"n7","nom":"Côté (bas)","g":{"XS":[-3,-2],"S":[-1.5,-1],"L":[1.5,1],"XL":[3,2]}},{"x":0,"y":100,"k":"n8","nom":"Ourlet","g":{"XS":[0,-2],"S":[0,-1],"L":[0,1],"XL":[0,2]}}],"coutures":{},"pinces":[{"sommet":{"x":10.8,"y":18.7},"gauche":{"x":9.55,"y":42},"droite":{"x":12.05,"y":42},"bas":{"x":10.8,"y":56}}],"crans":[{"x":24,"y":20.69},{"x":21.5,"y":42},{"x":16.5,"y":11.39}],"droitFil":{"a":{"x":14.03,"y":34},"b":{"x":14.03,"y":62}},"pli":{"a":{"x":0,"y":2},"b":{"x":0,"y":100}},"mesures":{}}],"assemblages":[{"a":{"p":"devant","k":"n3"},"b":{"p":"dos","k":"n3"}},{"a":{"p":"devant","k":"n5"},"b":{"p":"dos","k":"n5"}},{"a":{"p":"devant","k":"n6"},"b":{"p":"dos","k":"n6"}},{"a":{"p":"devant","k":"n7"},"b":{"p":"dos","k":"n7"}}]};
    var GR = {"ok":true,"tailleBase":"M","tailles":{"XS":[{"id":"devant","nom":"Devant","qte":1,"tissu":"principal","couture":1,"ourlet":3,"aupli":true,"contour":[{"x":0,"y":7.67,"k":"n1","nom":"Milieu"},{"x":6.17,"y":0,"c1":{"x":3.7,"y":7.67},"c2":{"x":6.17,"y":3.45},"k":"n2","nom":"Encolure"},{"x":18,"y":4.5,"k":"n3","nom":"Épaule"},{"x":22,"y":19.5,"c1":{"x":17.2,"y":10.73},"c2":{"x":18.6,"y":19.5},"k":"n4","nom":"Emmanchure"},{"x":19.5,"y":40,"k":"n5","nom":"Côté (taille)"},{"x":23.5,"y":60,"c1":{"x":20.7,"y":48},"c2":{"x":23.5,"y":54},"k":"n6","nom":"Côté (hanche)"},{"x":23.5,"y":98,"k":"n7","nom":"Côté (bas)"},{"x":0,"y":98,"k":"n8","nom":"Ourlet"}],"coutures":{},"pinces":[{"sommet":{"x":7.31,"y":26.98},"gauche":{"x":5.56,"y":40.49},"droite":{"x":7.94,"y":40.4},"bas":{"x":6.72,"y":54.31}}],"crans":[{"x":22,"y":19.49},{"x":19.5,"y":40},{"x":16.54,"y":11.97}],"droitFil":{"a":{"x":12.11,"y":32.54},"b":{"x":11.92,"y":60.18}},"pli":{"a":{"x":0,"y":7.67},"b":{"x":0,"y":98}},"mesures":{}},{"id":"dos","nom":"Dos","qte":2,"tissu":"principal","couture":1,"ourlet":3,"aupli":false,"contour":[{"x":0,"y":2,"k":"n1","nom":"Milieu"},{"x":6.17,"y":0,"c1":{"x":3.7,"y":2},"c2":{"x":6.17,"y":0.9},"k":"n2","nom":"Encolure"},{"x":18,"y":4,"k":"n3","nom":"Épaule"},{"x":21,"y":19.5,"c1":{"x":17.2,"y":10.73},"c2":{"x":18.45,"y":19.5},"k":"n4","nom":"Emmanchure"},{"x":18.5,"y":40,"k":"n5","nom":"Côté (taille)"},{"x":22.5,"y":60,"c1":{"x":19.7,"y":48},"c2":{"x":22.5,"y":54},"k":"n6","nom":"Côté (hanche)"},{"x":22.5,"y":98,"k":"n7","nom":"Côté (bas)"},{"x":0,"y":98,"k":"n8","nom":"Ourlet"}],"coutures":{},"pinces":[{"sommet":{"x":9.14,"y":18.02},"gauche":{"x":6.99,"y":40.39},"droite":{"x":9.37,"y":40.29},"bas":{"x":8.21,"y":54.26}}],"crans":[{"x":21,"y":19.49},{"x":18.5,"y":40},{"x":15.15,"y":11.03}],"droitFil":{"a":{"x":11.49,"y":32.51},"b":{"x":11.34,"y":60.17}},"pli":{"a":{"x":0,"y":2},"b":{"x":0,"y":98}},"mesures":{}}],"S":[{"id":"devant","nom":"Devant","qte":1,"tissu":"principal","couture":1,"ourlet":3,"aupli":true,"contour":[{"x":0,"y":7.83,"k":"n1","nom":"Milieu"},{"x":6.33,"y":0,"c1":{"x":3.8,"y":7.83},"c2":{"x":6.33,"y":3.53},"k":"n2","nom":"Encolure"},{"x":18.5,"y":4.5,"k":"n3","nom":"Épaule"},{"x":23.5,"y":20.1,"c1":{"x":17.7,"y":11.06},"c2":{"x":19.25,"y":20.1},"k":"n4","nom":"Emmanchure"},{"x":21,"y":41,"k":"n5","nom":"Côté (taille)"},{"x":25,"y":61,"c1":{"x":22.2,"y":49},"c2":{"x":25,"y":55},"k":"n6","nom":"Côté (hanche)"},{"x":25,"y":99,"k":"n7","nom":"Côté (bas)"},{"x":0,"y":99,"k":"n8","nom":"Ourlet"}],"coutures":{},"pinces":[{"sommet":{"x":8.25,"y":27.49},"gauche":{"x":6.76,"y":41.24},"droite":{"x":9.19,"y":41.2},"bas":{"x":7.96,"y":55.15}}],"crans":[{"x":23.5,"y":20.09},{"x":21,"y":41},{"x":17.27,"y":12.19}],"droitFil":{"a":{"x":13.34,"y":33.27},"b":{"x":13.25,"y":61.09}},"pli":{"a":{"x":0,"y":7.83},"b":{"x":0,"y":99}},"mesures":{}},{"id":"dos","nom":"Dos","qte":2,"tissu":"principal","couture":1,"ourlet":3,"aupli":false,"contour":[{"x":0,"y":2,"k":"n1","nom":"Milieu"},{"x":6.33,"y":0,"c1":{"x":3.8,"y":2},"c2":{"x":6.33,"y":0.9},"k":"n2","nom":"Encolure"},{"x":18.5,"y":4,"k":"n3","nom":"Épaule"},{"x":22.5,"y":20.1,"c1":{"x":17.7,"y":11.06},"c2":{"x":19.1,"y":20.1},"k":"n4","nom":"Emmanchure"},{"x":20,"y":41,"k":"n5","nom":"Côté (taille)"},{"x":24,"y":61,"c1":{"x":21.2,"y":49},"c2":{"x":24,"y":55},"k":"n6","nom":"Côté (hanche)"},{"x":24,"y":99,"k":"n7","nom":"Côté (bas)"},{"x":0,"y":99,"k":"n8","nom":"Ourlet"}],"coutures":{},"pinces":[{"sommet":{"x":9.97,"y":18.36},"gauche":{"x":8.27,"y":41.19},"droite":{"x":10.71,"y":41.15},"bas":{"x":9.5,"y":55.13}}],"crans":[{"x":22.5,"y":20.09},{"x":20,"y":41},{"x":15.82,"y":11.21}],"droitFil":{"a":{"x":12.76,"y":33.26},"b":{"x":12.69,"y":61.08}},"pli":{"a":{"x":0,"y":2},"b":{"x":0,"y":99}},"mesures":{}}],"M":[{"id":"devant","nom":"Devant","qte":1,"tissu":"principal","couture":1,"ourlet":3,"aupli":true,"contour":[{"x":0,"y":8,"k":"n1","nom":"Milieu","g":{"XS":[0,-0.33],"S":[0,-0.17],"L":[0,0.17],"XL":[0,0.33]}},{"x":6.5,"y":0,"c1":{"x":3.9,"y":8},"c2":{"x":6.5,"y":3.6},"k":"n2","nom":"Encolure","g":{"XS":[-0.33,0,-0.2,-0.33,-0.33,-0.15],"S":[-0.17,0,-0.1,-0.17,-0.17,-0.07],"L":[0.17,0,0.1,0.17,0.17,0.08],"XL":[0.33,0,0.2,0.33,0.33,0.15]}},{"x":19,"y":4.5,"k":"n3","nom":"Épaule","g":{"XS":[-1,0],"S":[-0.5,0],"L":[0.5,0],"XL":[1,0]}},{"x":25,"y":20.7,"c1":{"x":18.2,"y":11.39},"c2":{"x":19.9,"y":20.7},"k":"n4","nom":"Emmanchure","g":{"XS":[-3,-1.2,-1,-0.66,-1.3,-1.2],"S":[-1.5,-0.6,-0.5,-0.33,-0.65,-0.6],"L":[1.5,0.6,0.5,0.33,0.65,0.6],"XL":[3,1.2,1,0.66,1.3,1.2]}},{"x":22.5,"y":42,"k":"n5","nom":"Côté (taille)","g":{"XS":[-3,-2],"S":[-1.5,-1],"L":[1.5,1],"XL":[3,2]}},{"x":26.5,"y":62,"c1":{"x":23.7,"y":50},"c2":{"x":26.5,"y":56},"k":"n6","nom":"Côté (hanche)","g":{"XS":[-3,-2,-3,-2,-3,-2],"S":[-1.5,-1,-1.5,-1,-1.5,-1],"L":[1.5,1,1.5,1,1.5,1],"XL":[3,2,3,2,3,2]}},{"x":26.5,"y":100,"k":"n7","nom":"Côté (bas)","g":{"XS":[-3,-2],"S":[-1.5,-1],"L":[1.5,1],"XL":[3,2]}},{"x":0,"y":100,"k":"n8","nom":"Ourlet","g":{"XS":[0,-2],"S":[0,-1],"L":[0,1],"XL":[0,2]}}],"coutures":{},"pinces":[{"sommet":{"x":9.2,"y":28},"gauche":{"x":7.95,"y":42},"droite":{"x":10.45,"y":42},"bas":{"x":9.2,"y":56}}],"crans":[{"x":25,"y":20.69},{"x":22.5,"y":42},{"x":18,"y":12.42}],"droitFil":{"a":{"x":14.58,"y":34},"b":{"x":14.58,"y":62}},"pli":{"a":{"x":0,"y":8},"b":{"x":0,"y":100}},"mesures":{}},{"id":"dos","nom":"Dos","qte":2,"tissu":"principal","couture":1,"ourlet":3,"aupli":false,"contour":[{"x":0,"y":2,"k":"n1","nom":"Milieu","g":{"XS":[0,0],"S":[0,0],"L":[0,0],"XL":[0,0]}},{"x":6.5,"y":0,"c1":{"x":3.9,"y":2},"c2":{"x":6.5,"y":0.9},"k":"n2","nom":"Encolure","g":{"XS":[-0.33,0,-0.2,0,-0.33,0],"S":[-0.17,0,-0.1,0,-0.17,0],"L":[0.17,0,0.1,0,0.17,0],"XL":[0.33,0,0.2,0,0.33,0]}},{"x":19,"y":4,"k":"n3","nom":"Épaule","g":{"XS":[-1,0],"S":[-0.5,0],"L":[0.5,0],"XL":[1,0]}},{"x":24,"y":20.7,"c1":{"x":18.2,"y":11.39},"c2":{"x":19.75,"y":20.7},"k":"n4","nom":"Emmanchure","g":{"XS":[-3,-1.2,-1,-0.66,-1.3,-1.2],"S":[-1.5,-0.6,-0.5,-0.33,-0.65,-0.6],"L":[1.5,0.6,0.5,0.33,0.65,0.6],"XL":[3,1.2,1,0.66,1.3,1.2]}},{"x":21.5,"y":42,"k":"n5","nom":"Côté (taille)","g":{"XS":[-3,-2],"S":[-1.5,-1],"L":[1.5,1],"XL":[3,2]}},{"x":25.5,"y":62,"c1":{"x":22.7,"y":50},"c2":{"x":25.5,"y":56},"k":"n6","nom":"Côté (hanche)","g":{"XS":[-3,-2,-3,-2,-3,-2],"S":[-1.5,-1,-1.5,-1,-1.5,-1],"L":[1.5,1,1.5,1,1.5,1],"XL":[3,2,3,2,3,2]}},{"x":25.5,"y":100,"k":"n7","nom":"Côté (bas)","g":{"XS":[-3,-2],"S":[-1.5,-1],"L":[1.5,1],"XL":[3,2]}},{"x":0,"y":100,"k":"n8","nom":"Ourlet","g":{"XS":[0,-2],"S":[0,-1],"L":[0,1],"XL":[0,2]}}],"coutures":{},"pinces":[{"sommet":{"x":10.8,"y":18.7},"gauche":{"x":9.55,"y":42},"droite":{"x":12.05,"y":42},"bas":{"x":10.8,"y":56}}],"crans":[{"x":24,"y":20.69},{"x":21.5,"y":42},{"x":16.5,"y":11.39}],"droitFil":{"a":{"x":14.03,"y":34},"b":{"x":14.03,"y":62}},"pli":{"a":{"x":0,"y":2},"b":{"x":0,"y":100}},"mesures":{}}],"L":[{"id":"devant","nom":"Devant","qte":1,"tissu":"principal","couture":1,"ourlet":3,"aupli":true,"contour":[{"x":0,"y":8.17,"k":"n1","nom":"Milieu"},{"x":6.67,"y":0,"c1":{"x":4,"y":8.17},"c2":{"x":6.67,"y":3.68},"k":"n2","nom":"Encolure"},{"x":19.5,"y":4.5,"k":"n3","nom":"Épaule"},{"x":26.5,"y":21.3,"c1":{"x":18.7,"y":11.72},"c2":{"x":20.55,"y":21.3},"k":"n4","nom":"Emmanchure"},{"x":24,"y":43,"k":"n5","nom":"Côté (taille)"},{"x":28,"y":63,"c1":{"x":25.2,"y":51},"c2":{"x":28,"y":57},"k":"n6","nom":"Côté (hanche)"},{"x":28,"y":101,"k":"n7","nom":"Côté (bas)"},{"x":0,"y":101,"k":"n8","nom":"Ourlet"}],"coutures":{},"pinces":[{"sommet":{"x":10.15,"y":28.51},"gauche":{"x":9.14,"y":42.76},"droite":{"x":11.71,"y":42.8},"bas":{"x":10.44,"y":56.85}}],"crans":[{"x":26.5,"y":21.29},{"x":24,"y":43},{"x":18.73,"y":12.65}],"droitFil":{"a":{"x":15.82,"y":34.73},"b":{"x":15.91,"y":62.91}},"pli":{"a":{"x":0,"y":8.17},"b":{"x":0,"y":101}},"mesures":{}},{"id":"dos","nom":"Dos","qte":2,"tissu":"principal","couture":1,"ourlet":3,"aupli":false,"contour":[{"x":0,"y":2,"k":"n1","nom":"Milieu"},{"x":6.67,"y":0,"c1":{"x":4,"y":2},"c2":{"x":6.67,"y":0.9},"k":"n2","nom":"Encolure"},{"x":19.5,"y":4,"k":"n3","nom":"Épaule"},{"x":25.5,"y":21.3,"c1":{"x":18.7,"y":11.72},"c2":{"x":20.4,"y":21.3},"k":"n4","nom":"Emmanchure"},{"x":23,"y":43,"k":"n5","nom":"Côté (taille)"},{"x":27,"y":63,"c1":{"x":24.2,"y":51},"c2":{"x":27,"y":57},"k":"n6","nom":"Côté (hanche)"},{"x":27,"y":101,"k":"n7","nom":"Côté (bas)"},{"x":0,"y":101,"k":"n8","nom":"Ourlet"}],"coutures":{},"pinces":[{"sommet":{"x":11.63,"y":19.04},"gauche":{"x":10.83,"y":42.81},"droite":{"x":13.39,"y":42.85},"bas":{"x":12.1,"y":56.87}}],"crans":[{"x":25.5,"y":21.29},{"x":23,"y":43},{"x":17.18,"y":11.57}],"droitFil":{"a":{"x":15.3,"y":34.74},"b":{"x":15.37,"y":62.92}},"pli":{"a":{"x":0,"y":2},"b":{"x":0,"y":101}},"mesures":{}}],"XL":[{"id":"devant","nom":"Devant","qte":1,"tissu":"principal","couture":1,"ourlet":3,"aupli":true,"contour":[{"x":0,"y":8.33,"k":"n1","nom":"Milieu"},{"x":6.83,"y":0,"c1":{"x":4.1,"y":8.33},"c2":{"x":6.83,"y":3.75},"k":"n2","nom":"Encolure"},{"x":20,"y":4.5,"k":"n3","nom":"Épaule"},{"x":28,"y":21.9,"c1":{"x":19.2,"y":12.05},"c2":{"x":21.2,"y":21.9},"k":"n4","nom":"Emmanchure"},{"x":25.5,"y":44,"k":"n5","nom":"Côté (taille)"},{"x":29.5,"y":64,"c1":{"x":26.7,"y":52},"c2":{"x":29.5,"y":58},"k":"n6","nom":"Côté (hanche)"},{"x":29.5,"y":102,"k":"n7","nom":"Côté (bas)"},{"x":0,"y":102,"k":"n8","nom":"Ourlet"}],"coutures":{},"pinces":[{"sommet":{"x":11.09,"y":29.02},"gauche":{"x":10.34,"y":43.51},"droite":{"x":12.96,"y":43.6},"bas":{"x":11.68,"y":57.69}}],"crans":[{"x":28,"y":21.89},{"x":25.5,"y":44},{"x":19.46,"y":12.87}],"droitFil":{"a":{"x":17.05,"y":35.46},"b":{"x":17.24,"y":63.82}},"pli":{"a":{"x":0,"y":8.33},"b":{"x":0,"y":102}},"mesures":{}},{"id":"dos","nom":"Dos","qte":2,"tissu":"principal","couture":1,"ourlet":3,"aupli":false,"contour":[{"x":0,"y":2,"k":"n1","nom":"Milieu"},{"x":6.83,"y":0,"c1":{"x":4.1,"y":2},"c2":{"x":6.83,"y":0.9},"k":"n2","nom":"Encolure"},{"x":20,"y":4,"k":"n3","nom":"Épaule"},{"x":27,"y":21.9,"c1":{"x":19.2,"y":12.05},"c2":{"x":21.05,"y":21.9},"k":"n4","nom":"Emmanchure"},{"x":24.5,"y":44,"k":"n5","nom":"Côté (taille)"},{"x":28.5,"y":64,"c1":{"x":25.7,"y":52},"c2":{"x":28.5,"y":58},"k":"n6","nom":"Côté (hanche)"},{"x":28.5,"y":102,"k":"n7","nom":"Côté (bas)"},{"x":0,"y":102,"k":"n8","nom":"Ourlet"}],"coutures":{},"pinces":[{"sommet":{"x":12.46,"y":19.38},"gauche":{"x":12.11,"y":43.61},"droite":{"x":14.73,"y":43.71},"bas":{"x":13.39,"y":57.74}}],"crans":[{"x":27,"y":21.89},{"x":24.5,"y":44},{"x":17.85,"y":11.75}],"droitFil":{"a":{"x":16.57,"y":35.49},"b":{"x":16.72,"y":63.83}},"pli":{"a":{"x":0,"y":2},"b":{"x":0,"y":102}},"mesures":{}}]}};
    // atelier:exporter (lot 3, aperçu des tuiles) : produite par Atelier.exporterCoeur sur atl_essai1.
    var EXP = {"ok":true,"format":"tuiles","type":"pdf","nom":"Robe-droite-Lin-v2-tuiles-lettre.pdf","pages":21,"page":{"l":215.9,"h":279.4},"resume":{"cols":4,"rangs":5,"papier":"Lettre","largeur":69,"hauteur":102.4},"apercu":"<svg viewBox=\"-5 -5 763.6 1267\" preserveAspectRatio=\"xMidYMid meet\" style=\"width:100%;height:100%\"><g><path d=\"M125.8 83.6 L131.2 82.4 L136.5 80.5 L141.5 77.9 L146.3 74.7 L150.9 70.9 L155.1 66.5 L159.1 61.6 L162.6 56.3 L165.8 50.6 L168.5 44.7 L170.8 38.5 L172.6 32.3 L173.9 26.1 L174.7 20 L175.6 0 L320.7 52.2 L318.8 72.9 L318.2 86 L318.2 99.3 L318.8 112.7 L320 125.9 L321.9 138.8 L324.4 151.2 L327.4 162.9 L331.2 173.7 L335.4 183.4 L340.2 191.8 L345.5 198.7 L351.1 204.1 L356.9 207.9 L363.2 210.1 L381.1 212.2 L355.1 433.8 L357.3 447 L360 461.1 L362.9 474.8 L366 488.2 L369.3 501.3 L372.6 514.1 L375.9 526.6 L379.2 539 L382.3 551.1 L385.2 563.2 L387.9 575.1 L390.3 586.9 L392.2 598.7 L393.7 610.4 L394.7 622.2 L395 633.9 L395 1024 L120 1024 L120 84 Z\" fill=\"none\" stroke=\"#000\" stroke-width=\"0.35\"/><path d=\"M120 94 C159 94 185 50 185 14 L310 59 C302 127.9 319 221 370 221 L345 434 C357 514 385 574 385 634 L385 1014 L120 1014 L120 94 Z\" fill=\"none\" stroke=\"#555\" stroke-width=\"0.18\" stroke-dasharray=\"2.5 1.5\"/><path d=\"M370 220.9 L380.96 221.87\" stroke=\"#000\" stroke-width=\"0.3\"/><path d=\"M345 434 L355.94 435.15\" stroke=\"#000\" stroke-width=\"0.3\"/><path d=\"M300 138.2 L310.84 136.35\" stroke=\"#000\" stroke-width=\"0.3\"/><path d=\"M199.5 434 L212 294 L224.5 434 M199.5 434 L212 574 L224.5 434\" fill=\"none\" stroke=\"#000\" stroke-width=\"0.25\"/><path d=\"M265.8 354 L265.8 634 M263.46 628.47 L265.8 634 L268.14 628.47 M268.14 359.53 L265.8 354 L263.46 359.53\" fill=\"none\" stroke=\"#000\" stroke-width=\"0.3\"/><path d=\"M120 94 L120 1014\" stroke=\"#000\" stroke-width=\"0.5\" stroke-dasharray=\"10 3 2 3\"/><text x=\"128\" y=\"554\" font-size=\"4\" font-family=\"Arial\" transform=\"rotate(90 128 554)\">PLI — placer sur le pli du tissu</text><text x=\"252.5\" y=\"734\" font-size=\"6\" text-anchor=\"middle\" font-family=\"Arial\" font-weight=\"bold\">DEVANT</text><text x=\"252.5\" y=\"740\" font-size=\"3.6\" text-anchor=\"middle\" font-family=\"Arial\">Robe droite Lin</text><text x=\"252.5\" y=\"746\" font-size=\"3.6\" text-anchor=\"middle\" font-family=\"Arial\">Taille M</text><text x=\"252.5\" y=\"752\" font-size=\"3.6\" text-anchor=\"middle\" font-family=\"Arial\">Couper × 1 au pli · tissu principal</text><text x=\"252.5\" y=\"758\" font-size=\"3.6\" text-anchor=\"middle\" font-family=\"Arial\">Couture 1 cm comprise</text></g><g><path d=\"M431.8 22.9 L438.3 22.5 L444.4 22 L450.1 21.2 L455.5 20.3 L460.4 19.3 L464.9 18.2 L468.9 16.9 L472.4 15.6 L475.3 14.3 L477.6 13.1 L479.3 11.9 L480.2 11.1 L480.4 10.9 L480.1 11.5 L482.1 0 L625.7 45.9 L623.8 67.7 L623.1 81.7 L623 95.7 L623.4 109.7 L624.4 123.5 L626 136.9 L628.1 149.7 L630.8 161.8 L633.9 172.8 L637.6 182.7 L641.7 191.3 L646.2 198.3 L650.8 203.6 L655.5 207.2 L660.1 209.2 L676.1 211.4 L650.1 432.8 L652.3 446 L655 460.1 L657.9 473.8 L661 487.2 L664.3 500.3 L667.6 513.1 L670.9 525.6 L674.2 538 L677.3 550.1 L680.2 562.2 L682.9 574.1 L685.3 585.9 L687.2 597.7 L688.7 609.4 L689.7 621.2 L690 632.9 L690 1023 L415 1023 L415 23.2 Z\" fill=\"none\" stroke=\"#000\" stroke-width=\"0.35\"/><path d=\"M425 33 C464 33 490 22 490 13 L615 53 C607 126.9 622.5 220 665 220 L640 433 C652 513 680 573 680 633 L680 1013 L425 1013 L425 33 Z\" fill=\"none\" stroke=\"#555\" stroke-width=\"0.18\" stroke-dasharray=\"2.5 1.5\"/><path d=\"M665 219.9 L675.95 220.92\" stroke=\"#000\" stroke-width=\"0.3\"/><path d=\"M640 433 L650.94 434.15\" stroke=\"#000\" stroke-width=\"0.3\"/><path d=\"M590 126.9 L600.94 125.71\" stroke=\"#000\" stroke-width=\"0.3\"/><path d=\"M520.5 433 L533 200 L545.5 433 M520.5 433 L533 573 L545.5 433\" fill=\"none\" stroke=\"#000\" stroke-width=\"0.25\"/><path d=\"M565.3 353 L565.3 633 M562.96 627.47 L565.3 633 L567.64 627.47 M567.64 358.53 L565.3 353 L562.96 358.53\" fill=\"none\" stroke=\"#000\" stroke-width=\"0.3\"/><text x=\"552.5\" y=\"733\" font-size=\"6\" text-anchor=\"middle\" font-family=\"Arial\" font-weight=\"bold\">DOS</text><text x=\"552.5\" y=\"739\" font-size=\"3.6\" text-anchor=\"middle\" font-family=\"Arial\">Robe droite Lin</text><text x=\"552.5\" y=\"745\" font-size=\"3.6\" text-anchor=\"middle\" font-family=\"Arial\">Taille M</text><text x=\"552.5\" y=\"751\" font-size=\"3.6\" text-anchor=\"middle\" font-family=\"Arial\">Couper × 2 · tissu principal</text><text x=\"552.5\" y=\"757\" font-size=\"3.6\" text-anchor=\"middle\" font-family=\"Arial\">Couture 1 cm comprise</text></g><g><rect x=\"0\" y=\"0\" width=\"100\" height=\"100\" fill=\"none\" stroke=\"#000\" stroke-width=\"0.5\"/><text x=\"50\" y=\"46\" font-size=\"6\" text-anchor=\"middle\" font-family=\"Arial\">10 × 10 cm</text><text x=\"50\" y=\"56\" font-size=\"3.4\" text-anchor=\"middle\" font-family=\"Arial\">Mesurez-le : s’il ne fait pas 10 cm,</text><text x=\"50\" y=\"61\" font-size=\"3.4\" text-anchor=\"middle\" font-family=\"Arial\">l’impression n’est pas à 100 %.</text></g><rect x=\"0\" y=\"0\" width=\"195.9\" height=\"259.4\" fill=\"none\" stroke=\"#2563EB\" stroke-width=\"2.56\" stroke-dasharray=\"8.53\"/><text x=\"97.95\" y=\"129.7\" font-size=\"39.18\" text-anchor=\"middle\" fill=\"#2563EB\" fill-opacity=\"0.55\" font-family=\"Arial\">A1</text><rect x=\"185.9\" y=\"0\" width=\"195.9\" height=\"259.4\" fill=\"none\" stroke=\"#2563EB\" stroke-width=\"2.56\" stroke-dasharray=\"8.53\"/><text x=\"283.85\" y=\"129.7\" font-size=\"39.18\" text-anchor=\"middle\" fill=\"#2563EB\" fill-opacity=\"0.55\" font-family=\"Arial\">B1</text><rect x=\"371.8\" y=\"0\" width=\"195.9\" height=\"259.4\" fill=\"none\" stroke=\"#2563EB\" stroke-width=\"2.56\" stroke-dasharray=\"8.53\"/><text x=\"469.75\" y=\"129.7\" font-size=\"39.18\" text-anchor=\"middle\" fill=\"#2563EB\" fill-opacity=\"0.55\" font-family=\"Arial\">C1</text><rect x=\"557.7\" y=\"0\" width=\"195.9\" height=\"259.4\" fill=\"none\" stroke=\"#2563EB\" stroke-width=\"2.56\" stroke-dasharray=\"8.53\"/><text x=\"655.65\" y=\"129.7\" font-size=\"39.18\" text-anchor=\"middle\" fill=\"#2563EB\" fill-opacity=\"0.55\" font-family=\"Arial\">D1</text><rect x=\"0\" y=\"249.4\" width=\"195.9\" height=\"259.4\" fill=\"none\" stroke=\"#2563EB\" stroke-width=\"2.56\" stroke-dasharray=\"8.53\"/><text x=\"97.95\" y=\"379.1\" font-size=\"39.18\" text-anchor=\"middle\" fill=\"#2563EB\" fill-opacity=\"0.55\" font-family=\"Arial\">A2</text><rect x=\"185.9\" y=\"249.4\" width=\"195.9\" height=\"259.4\" fill=\"none\" stroke=\"#2563EB\" stroke-width=\"2.56\" stroke-dasharray=\"8.53\"/><text x=\"283.85\" y=\"379.1\" font-size=\"39.18\" text-anchor=\"middle\" fill=\"#2563EB\" fill-opacity=\"0.55\" font-family=\"Arial\">B2</text><rect x=\"371.8\" y=\"249.4\" width=\"195.9\" height=\"259.4\" fill=\"none\" stroke=\"#2563EB\" stroke-width=\"2.56\" stroke-dasharray=\"8.53\"/><text x=\"469.75\" y=\"379.1\" font-size=\"39.18\" text-anchor=\"middle\" fill=\"#2563EB\" fill-opacity=\"0.55\" font-family=\"Arial\">C2</text><rect x=\"557.7\" y=\"249.4\" width=\"195.9\" height=\"259.4\" fill=\"none\" stroke=\"#2563EB\" stroke-width=\"2.56\" stroke-dasharray=\"8.53\"/><text x=\"655.65\" y=\"379.1\" font-size=\"39.18\" text-anchor=\"middle\" fill=\"#2563EB\" fill-opacity=\"0.55\" font-family=\"Arial\">D2</text><rect x=\"0\" y=\"498.8\" width=\"195.9\" height=\"259.4\" fill=\"none\" stroke=\"#2563EB\" stroke-width=\"2.56\" stroke-dasharray=\"8.53\"/><text x=\"97.95\" y=\"628.5\" font-size=\"39.18\" text-anchor=\"middle\" fill=\"#2563EB\" fill-opacity=\"0.55\" font-family=\"Arial\">A3</text><rect x=\"185.9\" y=\"498.8\" width=\"195.9\" height=\"259.4\" fill=\"none\" stroke=\"#2563EB\" stroke-width=\"2.56\" stroke-dasharray=\"8.53\"/><text x=\"283.85\" y=\"628.5\" font-size=\"39.18\" text-anchor=\"middle\" fill=\"#2563EB\" fill-opacity=\"0.55\" font-family=\"Arial\">B3</text><rect x=\"371.8\" y=\"498.8\" width=\"195.9\" height=\"259.4\" fill=\"none\" stroke=\"#2563EB\" stroke-width=\"2.56\" stroke-dasharray=\"8.53\"/><text x=\"469.75\" y=\"628.5\" font-size=\"39.18\" text-anchor=\"middle\" fill=\"#2563EB\" fill-opacity=\"0.55\" font-family=\"Arial\">C3</text><rect x=\"557.7\" y=\"498.8\" width=\"195.9\" height=\"259.4\" fill=\"none\" stroke=\"#2563EB\" stroke-width=\"2.56\" stroke-dasharray=\"8.53\"/><text x=\"655.65\" y=\"628.5\" font-size=\"39.18\" text-anchor=\"middle\" fill=\"#2563EB\" fill-opacity=\"0.55\" font-family=\"Arial\">D3</text><rect x=\"0\" y=\"748.2\" width=\"195.9\" height=\"259.4\" fill=\"none\" stroke=\"#2563EB\" stroke-width=\"2.56\" stroke-dasharray=\"8.53\"/><text x=\"97.95\" y=\"877.9\" font-size=\"39.18\" text-anchor=\"middle\" fill=\"#2563EB\" fill-opacity=\"0.55\" font-family=\"Arial\">A4</text><rect x=\"185.9\" y=\"748.2\" width=\"195.9\" height=\"259.4\" fill=\"none\" stroke=\"#2563EB\" stroke-width=\"2.56\" stroke-dasharray=\"8.53\"/><text x=\"283.85\" y=\"877.9\" font-size=\"39.18\" text-anchor=\"middle\" fill=\"#2563EB\" fill-opacity=\"0.55\" font-family=\"Arial\">B4</text><rect x=\"371.8\" y=\"748.2\" width=\"195.9\" height=\"259.4\" fill=\"none\" stroke=\"#2563EB\" stroke-width=\"2.56\" stroke-dasharray=\"8.53\"/><text x=\"469.75\" y=\"877.9\" font-size=\"39.18\" text-anchor=\"middle\" fill=\"#2563EB\" fill-opacity=\"0.55\" font-family=\"Arial\">C4</text><rect x=\"557.7\" y=\"748.2\" width=\"195.9\" height=\"259.4\" fill=\"none\" stroke=\"#2563EB\" stroke-width=\"2.56\" stroke-dasharray=\"8.53\"/><text x=\"655.65\" y=\"877.9\" font-size=\"39.18\" text-anchor=\"middle\" fill=\"#2563EB\" fill-opacity=\"0.55\" font-family=\"Arial\">D4</text><rect x=\"0\" y=\"997.6\" width=\"195.9\" height=\"259.4\" fill=\"none\" stroke=\"#2563EB\" stroke-width=\"2.56\" stroke-dasharray=\"8.53\"/><text x=\"97.95\" y=\"1127.3\" font-size=\"39.18\" text-anchor=\"middle\" fill=\"#2563EB\" fill-opacity=\"0.55\" font-family=\"Arial\">A5</text><rect x=\"185.9\" y=\"997.6\" width=\"195.9\" height=\"259.4\" fill=\"none\" stroke=\"#2563EB\" stroke-width=\"2.56\" stroke-dasharray=\"8.53\"/><text x=\"283.85\" y=\"1127.3\" font-size=\"39.18\" text-anchor=\"middle\" fill=\"#2563EB\" fill-opacity=\"0.55\" font-family=\"Arial\">B5</text><rect x=\"371.8\" y=\"997.6\" width=\"195.9\" height=\"259.4\" fill=\"none\" stroke=\"#2563EB\" stroke-width=\"2.56\" stroke-dasharray=\"8.53\"/><text x=\"469.75\" y=\"1127.3\" font-size=\"39.18\" text-anchor=\"middle\" fill=\"#2563EB\" fill-opacity=\"0.55\" font-family=\"Arial\">C5</text><rect x=\"557.7\" y=\"997.6\" width=\"195.9\" height=\"259.4\" fill=\"none\" stroke=\"#2563EB\" stroke-width=\"2.56\" stroke-dasharray=\"8.53\"/><text x=\"655.65\" y=\"1127.3\" font-size=\"39.18\" text-anchor=\"middle\" fill=\"#2563EB\" fill-opacity=\"0.55\" font-family=\"Arial\">D5</text></svg>"};
    // atelier:apercu3d (lot 4) : produite par Atelier.apercu3dCoeur sur atl_essai1, taille M.
    var V3D = {"ok":true,"taille":"M","stature":165,"corps":[{"nom":"tronc","anneaux":[{"c":{"x":0,"y":65.6},"rx":16.67,"rz":10.33},{"c":{"x":0,"y":67.1},"rx":17.04,"rz":10.82},{"c":{"x":0,"y":68.6},"rx":17.41,"rz":11.31},{"c":{"x":0,"y":70.1},"rx":17.72,"rz":11.74},{"c":{"x":0,"y":71.6},"rx":17.92,"rz":12.03},{"c":{"x":0,"y":73.1},"rx":18.12,"rz":12.32},{"c":{"x":0,"y":74.6},"rx":18.32,"rz":12.61},{"c":{"x":0,"y":76.1},"rx":18.51,"rz":12.91},{"c":{"x":0,"y":77.6},"rx":18.38,"rz":12.88},{"c":{"x":0,"y":79.1},"rx":18.07,"rz":12.7},{"c":{"x":0,"y":80.6},"rx":17.77,"rz":12.51},{"c":{"x":0,"y":82.1},"rx":17.47,"rz":12.32},{"c":{"x":0,"y":83.6},"rx":17.16,"rz":12.13},{"c":{"x":0,"y":85.1},"rx":16.86,"rz":11.95},{"c":{"x":0,"y":86.6},"rx":16.56,"rz":11.76},{"c":{"x":0,"y":88.1},"rx":16.11,"rz":11.47},{"c":{"x":0,"y":89.6},"rx":15.67,"rz":11.17},{"c":{"x":0,"y":91.1},"rx":15.23,"rz":10.88},{"c":{"x":0,"y":92.6},"rx":14.78,"rz":10.58},{"c":{"x":0,"y":94.1},"rx":14.34,"rz":10.29},{"c":{"x":0,"y":95.6},"rx":13.9,"rz":9.99},{"c":{"x":0,"y":97.1},"rx":13.73,"rz":9.88},{"c":{"x":0,"y":98.6},"rx":14.1,"rz":10.15},{"c":{"x":0,"y":100.1},"rx":14.47,"rz":10.42},{"c":{"x":0,"y":101.6},"rx":14.85,"rz":10.69},{"c":{"x":0,"y":103.1},"rx":15.22,"rz":10.96},{"c":{"x":0,"y":104.6},"rx":15.59,"rz":11.22},{"c":{"x":0,"y":106.1},"rx":15.79,"rz":11.46},{"c":{"x":0,"y":107.6},"rx":15.99,"rz":11.69},{"c":{"x":0,"y":109.1},"rx":16.19,"rz":11.93},{"c":{"x":0,"y":110.6},"rx":16.39,"rz":12.17},{"c":{"x":0,"y":112.1},"rx":16.58,"rz":12.41},{"c":{"x":0,"y":113.6},"rx":16.68,"rz":12.39},{"c":{"x":0,"y":115.1},"rx":16.73,"rz":12.25},{"c":{"x":0,"y":116.6},"rx":16.77,"rz":12.1},{"c":{"x":0,"y":118.1},"rx":16.82,"rz":11.95},{"c":{"x":0,"y":119.6},"rx":16.86,"rz":11.81},{"c":{"x":0,"y":121.1},"rx":16.91,"rz":11.66},{"c":{"x":0,"y":122.6},"rx":16.96,"rz":11.51},{"c":{"x":0,"y":124.1},"rx":17,"rz":11.36},{"c":{"x":0,"y":125.6},"rx":17.05,"rz":11.21},{"c":{"x":0,"y":127.1},"rx":17.1,"rz":11.05},{"c":{"x":0,"y":128.6},"rx":17.14,"rz":10.9},{"c":{"x":0,"y":130.1},"rx":17.19,"rz":10.74},{"c":{"x":0,"y":131.6},"rx":17.24,"rz":10.59},{"c":{"x":0,"y":133.1},"rx":17.28,"rz":10.43},{"c":{"x":0,"y":134.6},"rx":17.28,"rz":8.81},{"c":{"x":0,"y":136.1},"rx":14.87,"rz":7.68},{"c":{"x":0,"y":137.6},"rx":8.9,"rz":7.18}],"fond":true},{"nom":"tete","anneaux":[{"c":{"x":0,"y":138.6},"rx":5.73,"rz":5.73},{"c":{"x":0,"y":146.6},"rx":5.44,"rz":5.44},{"c":{"x":0,"y":148.3},"rx":5.05,"rz":5.66},{"c":{"x":0,"y":150.84},"rx":6.96,"rz":7.79},{"c":{"x":0,"y":154.05},"rx":8.18,"rz":9.16},{"c":{"x":0,"y":157.6},"rx":8.6,"rz":9.63},{"c":{"x":0,"y":161.15},"rx":8.18,"rz":9.16},{"c":{"x":0,"y":164.36},"rx":6.96,"rz":7.79},{"c":{"x":0,"y":166.9},"rx":5.05,"rz":5.66},{"c":{"x":0,"y":168.54},"rx":2.66,"rz":2.98},{"c":{"x":0,"y":169.1},"rx":0.3,"rz":0.34}],"fond":true},{"nom":"bras droit","anneaux":[{"c":{"x":-20.5,"y":131.6,"z":0},"rx":4.81,"rz":4.42},{"c":{"x":-21.53,"y":128.78,"z":0},"rx":4.72,"rz":4.34},{"c":{"x":-22.55,"y":125.96,"z":0},"rx":4.64,"rz":4.27},{"c":{"x":-23.58,"y":123.14,"z":0},"rx":4.55,"rz":4.19},{"c":{"x":-24.6,"y":120.32,"z":0},"rx":4.47,"rz":4.11},{"c":{"x":-25.63,"y":117.5,"z":0},"rx":4.39,"rz":4.03},{"c":{"x":-26.66,"y":114.69,"z":0},"rx":4.3,"rz":3.96},{"c":{"x":-27.68,"y":111.87,"z":0},"rx":4.22,"rz":3.88},{"c":{"x":-28.71,"y":109.05,"z":0},"rx":4.13,"rz":3.8},{"c":{"x":-29.73,"y":106.23,"z":0},"rx":4.04,"rz":3.71},{"c":{"x":-30.76,"y":103.41,"z":0},"rx":3.9,"rz":3.59},{"c":{"x":-31.79,"y":100.59,"z":0},"rx":3.77,"rz":3.47},{"c":{"x":-32.81,"y":97.77,"z":0},"rx":3.64,"rz":3.35},{"c":{"x":-33.84,"y":94.95,"z":0},"rx":3.51,"rz":3.23},{"c":{"x":-34.86,"y":92.13,"z":0},"rx":3.38,"rz":3.11},{"c":{"x":-35.89,"y":89.31,"z":0},"rx":3.24,"rz":2.98},{"c":{"x":-36.92,"y":86.49,"z":0},"rx":3.11,"rz":2.86},{"c":{"x":-37.94,"y":83.68,"z":0},"rx":2.98,"rz":2.74},{"c":{"x":-38.97,"y":80.86,"z":0},"rx":2.85,"rz":2.62},{"c":{"x":-40,"y":78.04,"z":0},"rx":2.72,"rz":2.5},{"c":{"x":-41.02,"y":75.22,"z":0},"rx":2.58,"rz":2.38}],"fond":"fin"},{"nom":"bras gauche","anneaux":[{"c":{"x":20.5,"y":131.6,"z":0},"rx":4.81,"rz":4.42},{"c":{"x":21.53,"y":128.78,"z":0},"rx":4.72,"rz":4.34},{"c":{"x":22.55,"y":125.96,"z":0},"rx":4.64,"rz":4.27},{"c":{"x":23.58,"y":123.14,"z":0},"rx":4.55,"rz":4.19},{"c":{"x":24.6,"y":120.32,"z":0},"rx":4.47,"rz":4.11},{"c":{"x":25.63,"y":117.5,"z":0},"rx":4.39,"rz":4.03},{"c":{"x":26.66,"y":114.69,"z":0},"rx":4.3,"rz":3.96},{"c":{"x":27.68,"y":111.87,"z":0},"rx":4.22,"rz":3.88},{"c":{"x":28.71,"y":109.05,"z":0},"rx":4.13,"rz":3.8},{"c":{"x":29.73,"y":106.23,"z":0},"rx":4.04,"rz":3.71},{"c":{"x":30.76,"y":103.41,"z":0},"rx":3.9,"rz":3.59},{"c":{"x":31.79,"y":100.59,"z":0},"rx":3.77,"rz":3.47},{"c":{"x":32.81,"y":97.77,"z":0},"rx":3.64,"rz":3.35},{"c":{"x":33.84,"y":94.95,"z":0},"rx":3.51,"rz":3.23},{"c":{"x":34.86,"y":92.13,"z":0},"rx":3.38,"rz":3.11},{"c":{"x":35.89,"y":89.31,"z":0},"rx":3.24,"rz":2.98},{"c":{"x":36.92,"y":86.49,"z":0},"rx":3.11,"rz":2.86},{"c":{"x":37.94,"y":83.68,"z":0},"rx":2.98,"rz":2.74},{"c":{"x":38.97,"y":80.86,"z":0},"rx":2.85,"rz":2.62},{"c":{"x":40,"y":78.04,"z":0},"rx":2.72,"rz":2.5},{"c":{"x":41.02,"y":75.22,"z":0},"rx":2.58,"rz":2.38}],"fond":"fin"},{"nom":"jambe droite","anneaux":[{"c":{"x":-6.68,"y":0,"z":0},"rx":3.43,"rz":3.26},{"c":{"x":-6.78,"y":3,"z":0},"rx":3.52,"rz":3.34},{"c":{"x":-6.88,"y":6,"z":0},"rx":3.65,"rz":3.46},{"c":{"x":-6.97,"y":9,"z":0},"rx":4.03,"rz":3.83},{"c":{"x":-7.07,"y":12,"z":0},"rx":4.41,"rz":4.19},{"c":{"x":-7.16,"y":15,"z":0},"rx":4.8,"rz":4.56},{"c":{"x":-7.26,"y":18,"z":0},"rx":5.18,"rz":4.92},{"c":{"x":-7.36,"y":21,"z":0},"rx":5.55,"rz":5.27},{"c":{"x":-7.45,"y":24,"z":0},"rx":5.61,"rz":5.33},{"c":{"x":-7.55,"y":27,"z":0},"rx":5.66,"rz":5.38},{"c":{"x":-7.64,"y":30,"z":0},"rx":5.72,"rz":5.43},{"c":{"x":-7.74,"y":33,"z":0},"rx":5.78,"rz":5.49},{"c":{"x":-7.84,"y":36,"z":0},"rx":5.83,"rz":5.54},{"c":{"x":-7.93,"y":39,"z":0},"rx":5.99,"rz":5.69},{"c":{"x":-8.03,"y":42,"z":0},"rx":6.46,"rz":6.13},{"c":{"x":-8.13,"y":45,"z":0},"rx":6.93,"rz":6.58},{"c":{"x":-8.22,"y":48,"z":0},"rx":7.4,"rz":7.03},{"c":{"x":-8.32,"y":51,"z":0},"rx":7.86,"rz":7.47},{"c":{"x":-8.41,"y":54,"z":0},"rx":8.33,"rz":7.92},{"c":{"x":-8.51,"y":57,"z":0},"rx":8.8,"rz":8.36},{"c":{"x":-8.61,"y":60,"z":0},"rx":9.27,"rz":8.81},{"c":{"x":-8.7,"y":63,"z":0},"rx":9.53,"rz":9.06},{"c":{"x":-8.8,"y":66,"z":0},"rx":8.69,"rz":8.25},{"c":{"x":-8.89,"y":69,"z":0},"rx":8.79,"rz":8.35},{"c":{"x":-8.91,"y":72,"z":0},"rx":8.81,"rz":8.37}],"fond":"debut"},{"nom":"jambe gauche","anneaux":[{"c":{"x":6.68,"y":0,"z":0},"rx":3.43,"rz":3.26},{"c":{"x":6.78,"y":3,"z":0},"rx":3.52,"rz":3.34},{"c":{"x":6.88,"y":6,"z":0},"rx":3.65,"rz":3.46},{"c":{"x":6.97,"y":9,"z":0},"rx":4.03,"rz":3.83},{"c":{"x":7.07,"y":12,"z":0},"rx":4.41,"rz":4.19},{"c":{"x":7.16,"y":15,"z":0},"rx":4.8,"rz":4.56},{"c":{"x":7.26,"y":18,"z":0},"rx":5.18,"rz":4.92},{"c":{"x":7.36,"y":21,"z":0},"rx":5.55,"rz":5.27},{"c":{"x":7.45,"y":24,"z":0},"rx":5.61,"rz":5.33},{"c":{"x":7.55,"y":27,"z":0},"rx":5.66,"rz":5.38},{"c":{"x":7.64,"y":30,"z":0},"rx":5.72,"rz":5.43},{"c":{"x":7.74,"y":33,"z":0},"rx":5.78,"rz":5.49},{"c":{"x":7.84,"y":36,"z":0},"rx":5.83,"rz":5.54},{"c":{"x":7.93,"y":39,"z":0},"rx":5.99,"rz":5.69},{"c":{"x":8.03,"y":42,"z":0},"rx":6.46,"rz":6.13},{"c":{"x":8.13,"y":45,"z":0},"rx":6.93,"rz":6.58},{"c":{"x":8.22,"y":48,"z":0},"rx":7.4,"rz":7.03},{"c":{"x":8.32,"y":51,"z":0},"rx":7.86,"rz":7.47},{"c":{"x":8.41,"y":54,"z":0},"rx":8.33,"rz":7.92},{"c":{"x":8.51,"y":57,"z":0},"rx":8.8,"rz":8.36},{"c":{"x":8.61,"y":60,"z":0},"rx":9.27,"rz":8.81},{"c":{"x":8.7,"y":63,"z":0},"rx":9.53,"rz":9.06},{"c":{"x":8.8,"y":66,"z":0},"rx":8.69,"rz":8.25},{"c":{"x":8.89,"y":69,"z":0},"rx":8.79,"rz":8.35},{"c":{"x":8.91,"y":72,"z":0},"rx":8.81,"rz":8.37}],"fond":"debut"}],"vetement":[{"nom":"corps du vêtement","anneaux":[{"c":{"x":0,"y":138.4,"z":0},"rx":6.67,"rz":6.42,"e":null,"etat":"libre","yp":0.2,"sf":7.06,"sb":7.13},{"c":{"x":0,"y":137.4,"z":0},"rx":9.96,"rz":7.73,"e":null,"etat":"libre","yp":1.2,"sf":9.83,"sb":10.25},{"c":{"x":0,"y":136.4,"z":0},"rx":13.9,"rz":8.14,"e":null,"etat":"libre","yp":2.2,"sf":12.61,"sb":13.38},{"c":{"x":0,"y":135.4,"z":0},"rx":17.58,"rz":7.9,"e":null,"etat":"libre","yp":3.2,"sf":15.39,"sb":16.5},{"c":{"x":0,"y":134.4,"z":0},"rx":17.64,"rz":9.48,"e":null,"etat":"libre","yp":4.2,"sf":18.17,"sb":18.98},{"c":{"x":0,"y":133.4,"z":0},"rx":17.64,"rz":10.75,"e":null,"etat":"libre","yp":5.2,"sf":18.93,"sb":18.89},{"c":{"x":0,"y":132.4,"z":0},"rx":17.61,"rz":10.86,"e":null,"etat":"libre","yp":6.2,"sf":18.86,"sb":18.84},{"c":{"x":0,"y":131.4,"z":0},"rx":17.58,"rz":10.96,"e":null,"etat":"libre","yp":7.2,"sf":18.82,"sb":18.81},{"c":{"x":0,"y":130.4,"z":0},"rx":17.55,"rz":11.06,"e":null,"etat":"libre","yp":8.2,"sf":18.81,"sb":18.8},{"c":{"x":0,"y":129.4,"z":0},"rx":17.52,"rz":11.17,"e":null,"etat":"libre","yp":9.2,"sf":18.84,"sb":18.83},{"c":{"x":0,"y":128.4,"z":0},"rx":17.49,"rz":11.27,"e":null,"etat":"libre","yp":10.2,"sf":18.9,"sb":18.88},{"c":{"x":0,"y":127.4,"z":0},"rx":17.46,"rz":11.37,"e":null,"etat":"libre","yp":11.2,"sf":19,"sb":18.96},{"c":{"x":0,"y":126.4,"z":0},"rx":17.43,"rz":11.47,"e":null,"etat":"libre","yp":12.2,"sf":19.13,"sb":19.07},{"c":{"x":0,"y":125.4,"z":0},"rx":17.39,"rz":11.58,"e":null,"etat":"libre","yp":13.2,"sf":19.31,"sb":19.21},{"c":{"x":0,"y":124.4,"z":0},"rx":17.36,"rz":11.68,"e":null,"etat":"libre","yp":14.2,"sf":19.52,"sb":19.4},{"c":{"x":0,"y":123.4,"z":0},"rx":17.33,"rz":11.78,"e":null,"etat":"libre","yp":15.2,"sf":19.79,"sb":19.63},{"c":{"x":0,"y":122.4,"z":0},"rx":17.3,"rz":11.88,"e":null,"etat":"libre","yp":16.2,"sf":20.14,"sb":19.92},{"c":{"x":0,"y":121.4,"z":0},"rx":17.27,"rz":11.98,"e":null,"etat":"libre","yp":17.2,"sf":20.56,"sb":20.28},{"c":{"x":0,"y":120.4,"z":0},"rx":17.24,"rz":12.08,"e":null,"etat":"libre","yp":18.2,"sf":21.11,"sb":20.74},{"c":{"x":0,"y":119.4,"z":0},"rx":17.21,"rz":12.18,"e":null,"etat":"libre","yp":19.2,"sf":21.86,"sb":21.37},{"c":{"x":0,"y":118.4,"z":0},"rx":17.18,"rz":12.27,"e":null,"etat":"libre","yp":20.2,"sf":23.1,"sb":22.41},{"c":{"x":0,"y":117.4,"z":0},"rx":17.92,"rz":12.82,"e":6.07,"etat":"ajuste","yp":21.2,"sf":24.94,"sb":23.94},{"c":{"x":0,"y":116.4,"z":0},"rx":17.72,"rz":12.81,"e":5.21,"etat":"ajuste","yp":22.2,"sf":24.82,"sb":23.82},{"c":{"x":0,"y":115.4,"z":0},"rx":17.53,"rz":12.8,"e":4.35,"etat":"ajuste","yp":23.2,"sf":24.71,"sb":23.71},{"c":{"x":0,"y":114.4,"z":0},"rx":17.34,"rz":12.78,"e":3.49,"etat":"ajuste","yp":24.2,"sf":24.59,"sb":23.59},{"c":{"x":0,"y":113.4,"z":0},"rx":17.15,"rz":12.77,"e":2.63,"etat":"ajuste","yp":25.2,"sf":24.47,"sb":23.47},{"c":{"x":0,"y":112.4,"z":0},"rx":16.98,"rz":12.72,"e":1.99,"etat":"serre","yp":26.2,"sf":24.35,"sb":23.35},{"c":{"x":0,"y":111.4,"z":0},"rx":16.89,"rz":12.59,"e":2.2,"etat":"ajuste","yp":27.2,"sf":24.24,"sb":23.24},{"c":{"x":0,"y":110.4,"z":0},"rx":16.79,"rz":12.45,"e":2.35,"etat":"ajuste","yp":28.2,"sf":24.12,"sb":23.12},{"c":{"x":0,"y":109.4,"z":0},"rx":16.63,"rz":12.27,"e":2.21,"etat":"ajuste","yp":29.2,"sf":24,"sb":23},{"c":{"x":0,"y":108.4,"z":0},"rx":16.47,"rz":12.1,"e":2.07,"etat":"ajuste","yp":30.2,"sf":23.88,"sb":22.88},{"c":{"x":0,"y":107.4,"z":0},"rx":16.32,"rz":11.92,"e":1.93,"etat":"serre","yp":31.2,"sf":23.77,"sb":22.77},{"c":{"x":0,"y":106.4,"z":0},"rx":16.18,"rz":11.86,"e":1.78,"etat":"serre","yp":32.2,"sf":23.65,"sb":22.65},{"c":{"x":0,"y":105.4,"z":0},"rx":16.05,"rz":11.7,"e":1.64,"etat":"serre","yp":33.2,"sf":23.53,"sb":22.53},{"c":{"x":0,"y":104.4,"z":0},"rx":15.89,"rz":11.54,"e":1.59,"etat":"serre","yp":34.2,"sf":23.42,"sb":22.42},{"c":{"x":0,"y":103.4,"z":0},"rx":15.64,"rz":11.26,"e":1.9,"etat":"serre","yp":35.2,"sf":23.3,"sb":22.3},{"c":{"x":0,"y":102.4,"z":0},"rx":15.45,"rz":11.12,"e":2.21,"etat":"ajuste","yp":36.2,"sf":23.18,"sb":22.18},{"c":{"x":0,"y":101.4,"z":0},"rx":15.26,"rz":10.99,"e":2.52,"etat":"ajuste","yp":37.2,"sf":23.06,"sb":22.06},{"c":{"x":0,"y":100.4,"z":0},"rx":15.07,"rz":10.85,"e":2.83,"etat":"ajuste","yp":38.2,"sf":22.95,"sb":21.95},{"c":{"x":0,"y":99.4,"z":0},"rx":14.88,"rz":10.71,"e":3.14,"etat":"ajuste","yp":39.2,"sf":22.83,"sb":21.83},{"c":{"x":0,"y":98.4,"z":0},"rx":14.68,"rz":10.57,"e":3.44,"etat":"ajuste","yp":40.2,"sf":22.71,"sb":21.71},{"c":{"x":0,"y":97.4,"z":0},"rx":14.49,"rz":10.43,"e":3.75,"etat":"ajuste","yp":41.2,"sf":22.59,"sb":21.59},{"c":{"x":0,"y":96.4,"z":0},"rx":14.39,"rz":10.36,"e":3.96,"etat":"ajuste","yp":42.2,"sf":22.53,"sb":21.53},{"c":{"x":0,"y":95.4,"z":0},"rx":14.65,"rz":10.53,"e":3.77,"etat":"ajuste","yp":43.2,"sf":22.7,"sb":21.7},{"c":{"x":0,"y":94.4,"z":0},"rx":14.92,"rz":10.71,"e":3.65,"etat":"ajuste","yp":44.2,"sf":22.88,"sb":21.88},{"c":{"x":0,"y":93.4,"z":0},"rx":15.21,"rz":10.9,"e":3.6,"etat":"ajuste","yp":45.2,"sf":23.08,"sb":22.08},{"c":{"x":0,"y":92.4,"z":0},"rx":15.51,"rz":11.1,"e":3.62,"etat":"ajuste","yp":46.2,"sf":23.29,"sb":22.29},{"c":{"x":0,"y":91.4,"z":0},"rx":15.82,"rz":11.31,"e":3.7,"etat":"ajuste","yp":47.2,"sf":23.52,"sb":22.52},{"c":{"x":0,"y":90.4,"z":0},"rx":16.14,"rz":11.52,"e":3.82,"etat":"ajuste","yp":48.2,"sf":23.77,"sb":22.77},{"c":{"x":0,"y":89.4,"z":0},"rx":16.46,"rz":11.74,"e":3.98,"etat":"ajuste","yp":49.2,"sf":24.02,"sb":23.02},{"c":{"x":0,"y":88.4,"z":0},"rx":16.8,"rz":11.96,"e":4.17,"etat":"ajuste","yp":50.2,"sf":24.28,"sb":23.28},{"c":{"x":0,"y":87.4,"z":0},"rx":17.13,"rz":12.18,"e":4.38,"etat":"ajuste","yp":51.2,"sf":24.54,"sb":23.54},{"c":{"x":0,"y":86.4,"z":0},"rx":17.47,"rz":12.4,"e":4.7,"etat":"ajuste","yp":52.2,"sf":24.81,"sb":23.81},{"c":{"x":0,"y":85.4,"z":0},"rx":17.8,"rz":12.62,"e":5.42,"etat":"ajuste","yp":53.2,"sf":25.07,"sb":24.07},{"c":{"x":0,"y":84.4,"z":0},"rx":18.13,"rz":12.83,"e":6.11,"etat":"ajuste","yp":54.2,"sf":25.32,"sb":24.32},{"c":{"x":0,"y":83.4,"z":0},"rx":18.45,"rz":13.04,"e":6.75,"etat":"ajuste","yp":55.2,"sf":25.56,"sb":24.56},{"c":{"x":0,"y":82.4,"z":0},"rx":18.74,"rz":13.22,"e":7.18,"etat":"ajuste","yp":56.2,"sf":25.79,"sb":24.79},{"c":{"x":0,"y":81.4,"z":0},"rx":18.9,"rz":13.32,"e":6.96,"etat":"ajuste","yp":57.2,"sf":25.99,"sb":24.99},{"c":{"x":0,"y":80.4,"z":0},"rx":19.04,"rz":13.4,"e":6.63,"etat":"ajuste","yp":58.2,"sf":26.17,"sb":25.17},{"c":{"x":0,"y":79.4,"z":0},"rx":19.15,"rz":13.46,"e":6.16,"etat":"ajuste","yp":59.2,"sf":26.31,"sb":25.31},{"c":{"x":0,"y":78.4,"z":0},"rx":19.24,"rz":13.5,"e":5.54,"etat":"ajuste","yp":60.2,"sf":26.42,"sb":25.42},{"c":{"x":0,"y":77.4,"z":0},"rx":19.3,"rz":13.53,"e":4.76,"etat":"ajuste","yp":61.2,"sf":26.48,"sb":25.48},{"c":{"x":0,"y":76.4,"z":0},"rx":19.33,"rz":13.51,"e":4.2,"etat":"ajuste","yp":62.2,"sf":26.5,"sb":25.5},{"c":{"x":0,"y":75.4,"z":0},"rx":19.39,"rz":13.44,"e":5.2,"etat":"ajuste","yp":63.2,"sf":26.5,"sb":25.5},{"c":{"x":0,"y":74.4,"z":0},"rx":19.45,"rz":13.37,"e":6.2,"etat":"ajuste","yp":64.2,"sf":26.5,"sb":25.5},{"c":{"x":0,"y":73.4,"z":0},"rx":19.51,"rz":13.3,"e":7.2,"etat":"ajuste","yp":65.2,"sf":26.5,"sb":25.5},{"c":{"x":0,"y":72.4,"z":0},"rx":19.57,"rz":13.23,"e":8.2,"etat":"aise","yp":66.2,"sf":26.5,"sb":25.5},{"c":{"x":0,"y":71.4,"z":0},"rx":19.63,"rz":13.16,"e":9.2,"etat":"aise","yp":67.2,"sf":26.5,"sb":25.5},{"c":{"x":0,"y":70.4,"z":0},"rx":19.69,"rz":13.08,"e":10.2,"etat":"aise","yp":68.2,"sf":26.5,"sb":25.5},{"c":{"x":0,"y":69.4,"z":0},"rx":19.72,"rz":13.04,"e":null,"etat":"libre","yp":69.2,"sf":26.5,"sb":25.5},{"c":{"x":0,"y":68.4,"z":0},"rx":19.66,"rz":13.12,"e":null,"etat":"libre","yp":70.2,"sf":26.5,"sb":25.5},{"c":{"x":0,"y":67.4,"z":0},"rx":19.6,"rz":13.19,"e":null,"etat":"libre","yp":71.2,"sf":26.5,"sb":25.5},{"c":{"x":0,"y":66.4,"z":0},"rx":19.54,"rz":13.27,"e":null,"etat":"libre","yp":72.2,"sf":26.5,"sb":25.5},{"c":{"x":0,"y":65.4,"z":0},"rx":19.47,"rz":13.34,"e":null,"etat":"libre","yp":73.2,"sf":26.5,"sb":25.5},{"c":{"x":0,"y":64.4,"z":0},"rx":19.41,"rz":13.42,"e":null,"etat":"libre","yp":74.2,"sf":26.5,"sb":25.5},{"c":{"x":0,"y":63.4,"z":0},"rx":19.35,"rz":13.49,"e":null,"etat":"libre","yp":75.2,"sf":26.5,"sb":25.5},{"c":{"x":0,"y":62.4,"z":0},"rx":19.29,"rz":13.56,"e":null,"etat":"libre","yp":76.2,"sf":26.5,"sb":25.5},{"c":{"x":0,"y":61.4,"z":0},"rx":19.23,"rz":13.64,"e":null,"etat":"libre","yp":77.2,"sf":26.5,"sb":25.5},{"c":{"x":0,"y":60.4,"z":0},"rx":19.17,"rz":13.71,"e":null,"etat":"libre","yp":78.2,"sf":26.5,"sb":25.5},{"c":{"x":0,"y":59.4,"z":0},"rx":19.11,"rz":13.78,"e":null,"etat":"libre","yp":79.2,"sf":26.5,"sb":25.5},{"c":{"x":0,"y":58.4,"z":0},"rx":19.05,"rz":13.85,"e":null,"etat":"libre","yp":80.2,"sf":26.5,"sb":25.5},{"c":{"x":0,"y":57.4,"z":0},"rx":18.99,"rz":13.92,"e":null,"etat":"libre","yp":81.2,"sf":26.5,"sb":25.5},{"c":{"x":0,"y":56.4,"z":0},"rx":18.93,"rz":13.99,"e":null,"etat":"libre","yp":82.2,"sf":26.5,"sb":25.5},{"c":{"x":0,"y":55.4,"z":0},"rx":18.87,"rz":14.06,"e":null,"etat":"libre","yp":83.2,"sf":26.5,"sb":25.5},{"c":{"x":0,"y":54.4,"z":0},"rx":18.81,"rz":14.13,"e":null,"etat":"libre","yp":84.2,"sf":26.5,"sb":25.5},{"c":{"x":0,"y":53.4,"z":0},"rx":18.75,"rz":14.2,"e":null,"etat":"libre","yp":85.2,"sf":26.5,"sb":25.5},{"c":{"x":0,"y":52.4,"z":0},"rx":18.69,"rz":14.26,"e":null,"etat":"libre","yp":86.2,"sf":26.5,"sb":25.5},{"c":{"x":0,"y":51.4,"z":0},"rx":18.63,"rz":14.33,"e":null,"etat":"libre","yp":87.2,"sf":26.5,"sb":25.5},{"c":{"x":0,"y":50.4,"z":0},"rx":18.57,"rz":14.4,"e":null,"etat":"libre","yp":88.2,"sf":26.5,"sb":25.5},{"c":{"x":0,"y":49.4,"z":0},"rx":18.53,"rz":14.45,"e":null,"etat":"libre","yp":89.2,"sf":26.5,"sb":25.5},{"c":{"x":0,"y":48.4,"z":0},"rx":18.53,"rz":14.45,"e":null,"etat":"libre","yp":90.2,"sf":26.5,"sb":25.5},{"c":{"x":0,"y":47.4,"z":0},"rx":18.53,"rz":14.45,"e":null,"etat":"libre","yp":91.2,"sf":26.5,"sb":25.5},{"c":{"x":0,"y":46.4,"z":0},"rx":18.53,"rz":14.45,"e":null,"etat":"libre","yp":92.2,"sf":26.5,"sb":25.5},{"c":{"x":0,"y":45.4,"z":0},"rx":18.53,"rz":14.45,"e":null,"etat":"libre","yp":93.2,"sf":26.5,"sb":25.5},{"c":{"x":0,"y":44.4,"z":0},"rx":18.53,"rz":14.45,"e":null,"etat":"libre","yp":94.2,"sf":26.5,"sb":25.5},{"c":{"x":0,"y":43.4,"z":0},"rx":18.53,"rz":14.45,"e":null,"etat":"libre","yp":95.2,"sf":26.5,"sb":25.5},{"c":{"x":0,"y":42.4,"z":0},"rx":18.53,"rz":14.45,"e":null,"etat":"libre","yp":96.2,"sf":26.5,"sb":25.5},{"c":{"x":0,"y":41.4,"z":0},"rx":18.53,"rz":14.45,"e":null,"etat":"libre","yp":97.2,"sf":26.5,"sb":25.5},{"c":{"x":0,"y":40.4,"z":0},"rx":18.53,"rz":14.45,"e":null,"etat":"libre","yp":98.2,"sf":26.5,"sb":25.5},{"c":{"x":0,"y":39.4,"z":0},"rx":18.53,"rz":14.45,"e":null,"etat":"libre","yp":99.2,"sf":26.5,"sb":25.5}]}],"zones":[{"zone":"Poitrine","mesure":92,"vetement":93.99,"ecart":1.99,"etat":"serre"},{"zone":"Taille","mesure":74,"vetement":77.96,"ecart":3.96,"etat":"ajuste"},{"zone":"Hanches","mesure":100,"vetement":104.2,"ecart":4.2,"etat":"ajuste"}],"nonPosees":[],"base":"robe","pieces":[{"id":"devant","nom":"Devant","aupli":true,"pli":{"a":{"x":0,"y":8},"b":{"x":0,"y":100}},"contour":[{"x":0,"y":8},{"x":6.5,"y":0,"c1":{"x":3.9,"y":8},"c2":{"x":6.5,"y":3.6}},{"x":19,"y":4.5},{"x":25,"y":20.7,"c1":{"x":18.2,"y":11.39},"c2":{"x":19.9,"y":20.7}},{"x":22.5,"y":42},{"x":26.5,"y":62,"c1":{"x":23.7,"y":50},"c2":{"x":26.5,"y":56}},{"x":26.5,"y":100},{"x":0,"y":100}]},{"id":"dos","nom":"Dos","aupli":false,"pli":{"a":{"x":0,"y":2},"b":{"x":0,"y":100}},"contour":[{"x":0,"y":2},{"x":6.5,"y":0,"c1":{"x":3.9,"y":2},"c2":{"x":6.5,"y":0.9}},{"x":19,"y":4},{"x":24,"y":20.7,"c1":{"x":18.2,"y":11.39},"c2":{"x":19.75,"y":20.7}},{"x":21.5,"y":42},{"x":25.5,"y":62,"c1":{"x":22.7,"y":50},"c2":{"x":25.5,"y":56}},{"x":25.5,"y":100},{"x":0,"y":100}]}],"plaquage":"oui","pire":{"hauteur":104.4,"ecart":1.59,"etat":"serre","piece":"corps du vêtement"}};
    // Lot 5 : la robe avec un motif (atelier:donnees) et ses contrôles (atelier:motifControler), produits par le moteur du site.
    var DMO = {"ok":true,"modeles":[{"id":"atl_essai1","nom":"Robe droite Lin","ref":"","categorie":"robes","etat":"pret","base":"robe","options":{"encolure":"ronde","manche":"sans","longueur":58},"tailleBase":"M","tailles":["XS","S","M","L","XL"],"tableau":{"XS":{"poitrine":80,"taille":62,"hanches":88,"longDos":40,"carrure":34,"hautPoitrine":24,"cou":34,"tourBras":25,"longBras":58,"montant":25,"entrejambe":76},"S":{"poitrine":86,"taille":68,"hanches":94,"longDos":41,"carrure":35,"hautPoitrine":25,"cou":35,"tourBras":27,"longBras":59,"montant":26,"entrejambe":77},"M":{"poitrine":92,"taille":74,"hanches":100,"longDos":42,"carrure":36,"hautPoitrine":26,"cou":36,"tourBras":29,"longBras":60,"montant":27,"entrejambe":78},"L":{"poitrine":98,"taille":80,"hanches":106,"longDos":43,"carrure":37,"hautPoitrine":27,"cou":37,"tourBras":31,"longBras":61,"montant":28,"entrejambe":79},"XL":{"poitrine":104,"taille":86,"hanches":112,"longDos":44,"carrure":38,"hautPoitrine":28,"cou":38,"tourBras":33,"longBras":62,"montant":29,"entrejambe":80}},"aisances":{"poitrine":6,"taille":4,"hanches":4},"pieces":[{"id":"devant","nom":"Devant","qte":1,"tissu":"principal","couture":1,"ourlet":3,"aupli":true,"contour":[{"x":0,"y":8},{"x":6.5,"y":0,"c1":{"x":3.9,"y":8},"c2":{"x":6.5,"y":3.6}},{"x":19,"y":4.5},{"x":25,"y":20.7,"c1":{"x":18.2,"y":11.39},"c2":{"x":19.9,"y":20.7}},{"x":22.5,"y":42},{"x":26.5,"y":62,"c1":{"x":23.7,"y":50},"c2":{"x":26.5,"y":56}},{"x":26.5,"y":100},{"x":0,"y":100}],"pinces":[{"sommet":{"x":9.2,"y":28},"gauche":{"x":7.95,"y":42},"droite":{"x":10.45,"y":42},"bas":{"x":9.2,"y":56}}],"crans":[{"x":25,"y":20.69},{"x":22.5,"y":42},{"x":18,"y":12.42}],"droitFil":{"a":{"x":14.58,"y":34},"b":{"x":14.58,"y":62}},"pli":{"a":{"x":0,"y":8},"b":{"x":0,"y":100}},"mesures":{"emmanchure":18.93,"cote":41.88}},{"id":"dos","nom":"Dos","qte":2,"tissu":"principal","couture":1,"ourlet":3,"aupli":false,"contour":[{"x":0,"y":2},{"x":6.5,"y":0,"c1":{"x":3.9,"y":2},"c2":{"x":6.5,"y":0.9}},{"x":19,"y":4},{"x":24,"y":20.7,"c1":{"x":18.2,"y":11.39},"c2":{"x":19.75,"y":20.7}},{"x":21.5,"y":42},{"x":25.5,"y":62,"c1":{"x":22.7,"y":50},"c2":{"x":25.5,"y":56}},{"x":25.5,"y":100},{"x":0,"y":100}],"pinces":[{"sommet":{"x":10.8,"y":18.7},"gauche":{"x":9.55,"y":42},"droite":{"x":12.05,"y":42},"bas":{"x":10.8,"y":56}}],"crans":[{"x":24,"y":20.69},{"x":21.5,"y":42},{"x":16.5,"y":11.39}],"droitFil":{"a":{"x":14.03,"y":34},"b":{"x":14.03,"y":62}},"pli":{"a":{"x":0,"y":2},"b":{"x":0,"y":100}},"mesures":{"emmanchure":18.81,"cote":41.88}}],"produitId":"","notes":"Lin lavé 180 g","version":2,"versions":[{"n":1,"date":"2026-10-14T15:00:00.000Z","note":"généré (robe droite)"},{"n":2,"date":"2026-10-14T15:00:00.000Z","note":"encolure abaissée 1 cm"}],"createdAt":"2026-09-28T15:00:00.000Z","updatedAt":"2026-10-14T15:00:00.000Z","tissu":{"metres":0.99,"laize":140},"motif":{"mode":"place","piece":"devant","zone":{"x":-15,"y":12,"l":30,"h":35},"raccord":"droit","procede":"dtf","ppp":300,"souscouche":"auto","fond":"transparent","calques":[{"id":"c1","type":"forme","nom":"Soleil","x":7,"y":4,"l":16,"h":16,"rot":0,"opacite":1,"miroir":false,"visible":true,"forme":"ellipse","couleur":"#B4583C","contour":0,"plein":true},{"id":"c2","type":"texte","nom":"","x":4,"y":24,"l":22,"h":3.2,"rot":0,"opacite":1,"miroir":false,"visible":true,"texte":"SANDRIZA","police":"Arial","couleur":"#1C1B18","gras":true},{"id":"c3","type":"forme","nom":"Cadre","x":2,"y":2,"l":26,"h":31,"rot":0,"opacite":1,"miroir":false,"visible":true,"forme":"rect","couleur":"#1E3A5F","contour":0.03,"plein":false}]},"vignette":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"-28.5 -2 57 104\" preserveAspectRatio=\"xMidYMid meet\" aria-hidden=\"true\"><path d=\"M0 8 C3.9 8 6.5 3.6 6.5 0 L19 4.5 C18.2 11.39 19.9 20.7 25 20.7 L22.5 42 C23.7 50 26.5 56 26.5 62 L26.5 100 L0 100 L-26.5 100 L-26.5 62 C-26.5 56 -23.7 50 -22.5 42 L-25 20.7 C-19.9 20.7 -18.2 11.39 -19 4.5 L-6.5 0 C-6.5 3.6 -3.9 8 0 8 L0 8 Z\" fill=\"#FFFFFF\" stroke=\"#1C1B18\" stroke-width=\"0.18\" stroke-linejoin=\"round\"/><path d=\"M7.95 42 L9.2 28 L10.45 42\" fill=\"none\" stroke=\"#1C1B18\" stroke-width=\"0.1\"/><path d=\"M-7.95 42 L-9.2 28 L-10.45 42\" fill=\"none\" stroke=\"#1C1B18\" stroke-width=\"0.1\"/><path d=\"M-26.5 98.4 L26.5 98.4\" fill=\"none\" stroke=\"#1C1B18\" stroke-width=\"0.1\" stroke-dasharray=\"0.45 0.3\"/><path d=\"M0.05 8.7 L0.81 8.64 L1.59 8.48 L2.33 8.21 L3.02 7.86 L3.66 7.43 L4.25 6.93 L4.79 6.37 L5.28 5.76 L5.71 5.12 L6.1 4.43 L6.42 3.72 L6.7 2.99 L6.91 2.24 L7.07 1.49 L7.17 0.74 L7.2 0.03\" fill=\"none\" stroke=\"#1C1B18\" stroke-width=\"0.1\" stroke-dasharray=\"0.45 0.3\"/><path d=\"M-0.05 8.7 L-0.81 8.64 L-1.59 8.48 L-2.33 8.21 L-3.02 7.86 L-3.66 7.43 L-4.25 6.93 L-4.79 6.37 L-5.28 5.76 L-5.71 5.12 L-6.1 4.43 L-6.42 3.72 L-6.7 2.99 L-6.91 2.24 L-7.07 1.49 L-7.17 0.74 L-7.2 0.03\" fill=\"none\" stroke=\"#1C1B18\" stroke-width=\"0.1\" stroke-dasharray=\"0.45 0.3\"/></svg>"},{"id":"atl_essai2","nom":"Chemisier col rond","ref":"HT-022","categorie":"hauts","etat":"brouillon","base":"chemisier","options":{"encolure":"ronde","manche":"longue","longueur":20},"tailleBase":"M","tailles":["S","M","L"],"tableau":{"XS":{"poitrine":80,"taille":62,"hanches":88,"longDos":40,"carrure":34,"hautPoitrine":24,"cou":34,"tourBras":25,"longBras":58,"montant":25,"entrejambe":76},"S":{"poitrine":86,"taille":68,"hanches":94,"longDos":41,"carrure":35,"hautPoitrine":25,"cou":35,"tourBras":27,"longBras":59,"montant":26,"entrejambe":77},"M":{"poitrine":92,"taille":74,"hanches":100,"longDos":42,"carrure":36,"hautPoitrine":26,"cou":36,"tourBras":29,"longBras":60,"montant":27,"entrejambe":78},"L":{"poitrine":98,"taille":80,"hanches":106,"longDos":43,"carrure":37,"hautPoitrine":27,"cou":37,"tourBras":31,"longBras":61,"montant":28,"entrejambe":79},"XL":{"poitrine":104,"taille":86,"hanches":112,"longDos":44,"carrure":38,"hautPoitrine":28,"cou":38,"tourBras":33,"longBras":62,"montant":29,"entrejambe":80}},"aisances":{"poitrine":6,"taille":4,"hanches":4},"pieces":[{"id":"devant","nom":"Devant","qte":1,"tissu":"principal","couture":1,"ourlet":3,"aupli":true,"contour":[{"x":0,"y":8},{"x":6.5,"y":0,"c1":{"x":3.9,"y":8},"c2":{"x":6.5,"y":3.6}},{"x":19,"y":4.5},{"x":26,"y":20.7,"c1":{"x":18.2,"y":11.39},"c2":{"x":20.05,"y":20.7}},{"x":22.5,"y":42},{"x":27.5,"y":62,"c1":{"x":24,"y":50},"c2":{"x":27.5,"y":56}},{"x":0,"y":62}],"pinces":[],"crans":[{"x":26,"y":20.69},{"x":22.5,"y":42},{"x":18,"y":12.42}],"droitFil":{"a":{"x":15.13,"y":34},"b":{"x":15.13,"y":58}},"pli":{"a":{"x":0,"y":8},"b":{"x":0,"y":62}},"mesures":{"emmanchure":19.57,"cote":42.26}},{"id":"dos","nom":"Dos","qte":1,"tissu":"principal","couture":1,"ourlet":3,"aupli":true,"contour":[{"x":0,"y":2},{"x":6.5,"y":0,"c1":{"x":3.9,"y":2},"c2":{"x":6.5,"y":0.9}},{"x":19,"y":4},{"x":25,"y":20.7,"c1":{"x":18.2,"y":11.39},"c2":{"x":19.9,"y":20.7}},{"x":21.5,"y":42},{"x":26.5,"y":62,"c1":{"x":23,"y":50},"c2":{"x":26.5,"y":56}},{"x":0,"y":62}],"pinces":[],"crans":[{"x":25,"y":20.69},{"x":21.5,"y":42},{"x":16.5,"y":11.39}],"droitFil":{"a":{"x":14.58,"y":34},"b":{"x":14.58,"y":58}},"pli":{"a":{"x":0,"y":2},"b":{"x":0,"y":62}},"mesures":{"emmanchure":19.42,"cote":42.26}},{"id":"manche","nom":"Manche","qte":2,"tissu":"principal","couture":1,"ourlet":3,"aupli":false,"contour":[{"x":-17,"y":10.43},{"x":0,"y":0,"c1":{"x":-9.35,"y":8.87},"c2":{"x":-7.65,"y":0}},{"x":17,"y":10.43,"c1":{"x":7.65,"y":0},"c2":{"x":9.35,"y":8.87}},{"x":12.24,"y":60},{"x":-12.24,"y":60}],"pinces":[],"crans":[{"x":0,"y":0},{"x":-10.54,"y":6.47},{"x":10.2,"y":6.26},{"x":10.88,"y":6.89}],"droitFil":{"a":{"x":0,"y":14.43},"b":{"x":0,"y":56}},"pli":null,"mesures":{"tete":40.93,"embu":1.94}}],"produitId":"","notes":"","version":1,"versions":[{"n":1,"date":"2026-10-14T15:00:00.000Z","note":"généré (chemisier)"}],"createdAt":"2026-09-28T15:00:00.000Z","updatedAt":"2026-10-14T15:00:00.000Z","tissu":{"metres":0.94,"laize":140},"vignette":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"-51 -2 102 66.58\" preserveAspectRatio=\"xMidYMid meet\" aria-hidden=\"true\"><path d=\"M19 4.5 L49 56.46 L38.4 62.58 L9.49 22.03 L19 4.5 Z\" fill=\"#FFFFFF\" stroke=\"#1C1B18\" stroke-width=\"0.18\" stroke-linejoin=\"round\"/><path d=\"M48.2 55.08 L37.6 61.2\" fill=\"none\" stroke=\"#1C1B18\" stroke-width=\"0.1\" stroke-dasharray=\"0.45 0.3\"/><path d=\"M-19 4.5 L-49 56.46 L-38.4 62.58 L-9.49 22.03 L-19 4.5 Z\" fill=\"#FFFFFF\" stroke=\"#1C1B18\" stroke-width=\"0.18\" stroke-linejoin=\"round\"/><path d=\"M-48.2 55.08 L-37.6 61.2\" fill=\"none\" stroke=\"#1C1B18\" stroke-width=\"0.1\" stroke-dasharray=\"0.45 0.3\"/><path d=\"M0 8 C3.9 8 6.5 3.6 6.5 0 L19 4.5 C18.2 11.39 20.05 20.7 26 20.7 L22.5 42 C24 50 27.5 56 27.5 62 L0 62 L-27.5 62 C-27.5 56 -24 50 -22.5 42 L-26 20.7 C-20.05 20.7 -18.2 11.39 -19 4.5 L-6.5 0 C-6.5 3.6 -3.9 8 0 8 L0 8 Z\" fill=\"#FFFFFF\" stroke=\"#1C1B18\" stroke-width=\"0.18\" stroke-linejoin=\"round\"/><path d=\"M-27.5 60.4 L27.5 60.4\" fill=\"none\" stroke=\"#1C1B18\" stroke-width=\"0.1\" stroke-dasharray=\"0.45 0.3\"/><path d=\"M0.05 8.7 L0.81 8.64 L1.59 8.48 L2.33 8.21 L3.02 7.86 L3.66 7.43 L4.25 6.93 L4.79 6.37 L5.28 5.76 L5.71 5.12 L6.1 4.43 L6.42 3.72 L6.7 2.99 L6.91 2.24 L7.07 1.49 L7.17 0.74 L7.2 0.03\" fill=\"none\" stroke=\"#1C1B18\" stroke-width=\"0.1\" stroke-dasharray=\"0.45 0.3\"/><path d=\"M-0.05 8.7 L-0.81 8.64 L-1.59 8.48 L-2.33 8.21 L-3.02 7.86 L-3.66 7.43 L-4.25 6.93 L-4.79 6.37 L-5.28 5.76 L-5.71 5.12 L-6.1 4.43 L-6.42 3.72 L-6.7 2.99 L-6.91 2.24 L-7.07 1.49 L-7.17 0.74 L-7.2 0.03\" fill=\"none\" stroke=\"#1C1B18\" stroke-width=\"0.1\" stroke-dasharray=\"0.45 0.3\"/></svg>"},{"id":"atl_essai3","nom":"Pantalon large","ref":"PA-008","categorie":"pantalons","etat":"brouillon","base":"pantalon","options":{"forme":"large","longueur":0},"tailleBase":"M","tailles":["XS","S","M","L","XL"],"tableau":{"XS":{"poitrine":80,"taille":62,"hanches":88,"longDos":40,"carrure":34,"hautPoitrine":24,"cou":34,"tourBras":25,"longBras":58,"montant":25,"entrejambe":76},"S":{"poitrine":86,"taille":68,"hanches":94,"longDos":41,"carrure":35,"hautPoitrine":25,"cou":35,"tourBras":27,"longBras":59,"montant":26,"entrejambe":77},"M":{"poitrine":92,"taille":74,"hanches":100,"longDos":42,"carrure":36,"hautPoitrine":26,"cou":36,"tourBras":29,"longBras":60,"montant":27,"entrejambe":78},"L":{"poitrine":98,"taille":80,"hanches":106,"longDos":43,"carrure":37,"hautPoitrine":27,"cou":37,"tourBras":31,"longBras":61,"montant":28,"entrejambe":79},"XL":{"poitrine":104,"taille":86,"hanches":112,"longDos":44,"carrure":38,"hautPoitrine":28,"cou":38,"tourBras":33,"longBras":62,"montant":29,"entrejambe":80}},"aisances":{"poitrine":6,"taille":4,"hanches":4},"pieces":[{"id":"devant","nom":"Devant","qte":2,"tissu":"principal","couture":1,"ourlet":3,"aupli":false,"contour":[{"x":0,"y":0},{"x":21.5,"y":0},{"x":25.5,"y":15.4},{"x":31.75,"y":28,"c1":{"x":25.5,"y":23.8},"c2":{"x":28,"y":28}},{"x":30.88,"y":67},{"x":31.88,"y":106},{"x":-0.12,"y":106},{"x":0.88,"y":67},{"x":0,"y":0,"c1":{"x":-0.5,"y":19.6},"c2":{"x":-0.4,"y":7}}],"pinces":[{"sommet":{"x":10.75,"y":9},"gauche":{"x":9.5,"y":0.1},"droite":{"x":12,"y":0.1},"bas":null}],"crans":[{"x":30.88,"y":67},{"x":0.88,"y":67},{"x":28,"y":26.6}],"droitFil":{"a":{"x":15.88,"y":32},"b":{"x":15.88,"y":100}},"pli":null,"mesures":{"fourche":15.52,"entrejambe":78.02}},{"id":"dos","nom":"Dos","qte":2,"tissu":"principal","couture":1,"ourlet":3,"aupli":false,"contour":[{"x":0,"y":0},{"x":22.5,"y":-2},{"x":26.5,"y":15.4},{"x":39,"y":28,"c1":{"x":26.5,"y":23.8},"c2":{"x":31.5,"y":28}},{"x":34.5,"y":67},{"x":35.5,"y":106},{"x":3.5,"y":106},{"x":4.5,"y":67},{"x":0,"y":0,"c1":{"x":-0.5,"y":19.6},"c2":{"x":-0.4,"y":7}}],"pinces":[{"sommet":{"x":11.25,"y":12},"gauche":{"x":10,"y":-1},"droite":{"x":12.5,"y":-1.2},"bas":null}],"crans":[{"x":34.5,"y":67},{"x":4.5,"y":67},{"x":32.75,"y":26.88},{"x":30.25,"y":25.2}],"droitFil":{"a":{"x":19.5,"y":32},"b":{"x":19.5,"y":100}},"pli":null,"mesures":{"fourche":20.18,"entrejambe":78.27}}],"produitId":"","notes":"","version":1,"versions":[{"n":1,"date":"2026-10-14T15:00:00.000Z","note":"généré (pantalon)"}],"createdAt":"2026-09-28T15:00:00.000Z","updatedAt":"2026-10-14T15:00:00.000Z","tissu":{"metres":1.34,"laize":140},"vignette":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"-35 -6 70 114\" preserveAspectRatio=\"xMidYMid meet\" aria-hidden=\"true\"><path d=\"M-27.79 0 L0 0 L0 106 L-1 106 L-1 106 L-33 106 L-33 106 C-33 106 -30.88 106 -30.88 63.6 C-30.88 31.8 -27.79 12.72 -27.79 0 L-27.79 0 Z\" fill=\"#FFFFFF\" stroke=\"#1C1B18\" stroke-width=\"0.18\" stroke-linejoin=\"round\"/><path d=\"M-33 104 L-1 104\" fill=\"none\" stroke=\"#1C1B18\" stroke-width=\"0.1\" stroke-dasharray=\"0.45 0.3\"/><path d=\"M27.79 0 L0 0 L0 106 L1 106 L1 106 L33 106 L33 106 C33 106 30.88 106 30.88 63.6 C30.88 31.8 27.79 12.72 27.79 0 L27.79 0 Z\" fill=\"#FFFFFF\" stroke=\"#1C1B18\" stroke-width=\"0.18\" stroke-linejoin=\"round\"/><path d=\"M33 104 L1 104\" fill=\"none\" stroke=\"#1C1B18\" stroke-width=\"0.1\" stroke-dasharray=\"0.45 0.3\"/><path d=\"M-27.79 -4 L27.79 -4 L27.79 0 L-27.79 0 L-27.79 -4 Z\" fill=\"#FFFFFF\" stroke=\"#1C1B18\" stroke-width=\"0.18\" stroke-linejoin=\"round\"/><path d=\"M-2.5 0 L-2.5 15 L0 17\" fill=\"none\" stroke=\"#1C1B18\" stroke-width=\"0.1\" stroke-dasharray=\"0.45 0.3\"/></svg>"}],"bases":[{"cle":"robe","nom":"Robe droite","categorie":"robes","pieces":"devant, dos, pinces de taille","options":{"encolure":"ronde","manche":"sans","longueur":58}},{"cle":"chemisier","nom":"Chemisier","categorie":"hauts","pieces":"devant, dos, manche","options":{"encolure":"ronde","manche":"longue","longueur":20}},{"cle":"jupe","nom":"Jupe","categorie":"jupes","pieces":"devant, dos, pinces","options":{"forme":"droite","longueur":58}},{"cle":"pantalon","nom":"Pantalon","categorie":"pantalons","pieces":"devant, dos","options":{"forme":"droit","longueur":0}}],"categories":[{"cle":"robes","nom":"Robes"},{"cle":"hauts","nom":"Hauts"},{"cle":"pantalons","nom":"Pantalons"},{"cle":"jupes","nom":"Jupes"},{"cle":"manteaux","nom":"Manteaux"},{"cle":"motifs","nom":"Motifs"}],"etats":[{"cle":"brouillon","nom":"Brouillon"},{"cle":"pret","nom":"Prêt à couper"},{"cle":"archive","nom":"Archivé"}],"options":{"encolure":[{"cle":"ronde","nom":"Ronde"},{"cle":"v","nom":"En V"},{"cle":"bateau","nom":"Bateau"}],"manche":[{"cle":"sans","nom":"Sans manche"},{"cle":"courte","nom":"Courte"},{"cle":"longue","nom":"Longue"}],"formeJupe":[{"cle":"droite","nom":"Droite"},{"cle":"crayon","nom":"Crayon"},{"cle":"evasee","nom":"Évasée"}],"formePantalon":[{"cle":"droit","nom":"Droit"},{"cle":"large","nom":"Large"},{"cle":"fusele","nom":"Fuselé"}]},"mesures":[{"cle":"poitrine","nom":"Tour de poitrine"},{"cle":"taille","nom":"Tour de taille"},{"cle":"hanches","nom":"Tour de hanches"},{"cle":"longDos","nom":"Longueur taille-dos"},{"cle":"carrure","nom":"Carrure dos"},{"cle":"hautPoitrine","nom":"Hauteur de poitrine"},{"cle":"cou","nom":"Tour de cou"},{"cle":"tourBras","nom":"Tour de bras"},{"cle":"longBras","nom":"Longueur de bras"},{"cle":"montant","nom":"Hauteur de montant"},{"cle":"entrejambe","nom":"Longueur d’entrejambe"}],"tailles":["XS","S","M","L","XL"],"standard":{"XS":{"poitrine":80,"taille":62,"hanches":88,"longDos":40,"carrure":34,"hautPoitrine":24,"cou":34,"tourBras":25,"longBras":58,"montant":25,"entrejambe":76},"S":{"poitrine":86,"taille":68,"hanches":94,"longDos":41,"carrure":35,"hautPoitrine":25,"cou":35,"tourBras":27,"longBras":59,"montant":26,"entrejambe":77},"M":{"poitrine":92,"taille":74,"hanches":100,"longDos":42,"carrure":36,"hautPoitrine":26,"cou":36,"tourBras":29,"longBras":60,"montant":27,"entrejambe":78},"L":{"poitrine":98,"taille":80,"hanches":106,"longDos":43,"carrure":37,"hautPoitrine":27,"cou":37,"tourBras":31,"longBras":61,"montant":28,"entrejambe":79},"XL":{"poitrine":104,"taille":86,"hanches":112,"longDos":44,"carrure":38,"hautPoitrine":28,"cou":38,"tourBras":33,"longBras":62,"montant":29,"entrejambe":80}},"aisances":{"poitrine":6,"taille":4,"hanches":4},"produits":[{"id":"prod_0011","nom":"Robe ZENXAS"},{"id":"prod_0012","nom":"Pantalon Yaolin"}],"peutAjouter":true,"peutModifier":true,"peutSupprimer":true};
    var MOC = {"ok":true,"controles":[{"niveau":"bon","cle":"zone","v":{},"texte":"Tout le design est dans la zone d’impression."},{"niveau":"err","cle":"trait","calque":"c3","v":{"nom":"Cadre","mm":0.3,"min":0.5},"texte":"« Cadre » : trait de 0,3 mm, trop fin pour ce procédé (min. 0,5 mm)."},{"niveau":"bon","cle":"souscouche","v":{"pleine":false},"texte":"Sous-couche blanche : automatique (sous ce qui est imprimé) — à régler dans le logiciel de l’imprimante."}],"motif":{"mode":"place","piece":"devant","zone":{"x":-15,"y":12,"l":30,"h":35},"raccord":"droit","procede":"dtf","ppp":300,"souscouche":"auto","fond":"transparent","calques":[{"id":"c1","type":"forme","nom":"Soleil","x":7,"y":4,"l":16,"h":16,"rot":0,"opacite":1,"miroir":false,"visible":true,"forme":"ellipse","couleur":"#B4583C","contour":0,"plein":true},{"id":"c2","type":"texte","nom":"","x":4,"y":24,"l":22,"h":3.2,"rot":0,"opacite":1,"miroir":false,"visible":true,"texte":"SANDRIZA","police":"Arial","couleur":"#1C1B18","gras":true},{"id":"c3","type":"forme","nom":"Cadre","x":2,"y":2,"l":26,"h":31,"rot":0,"opacite":1,"miroir":false,"visible":true,"forme":"rect","couleur":"#1E3A5F","contour":0.03,"plein":false}]}};
    var gestes = { 'atelier:ecrire': { ok: true, id: 'atl_essai1' }, 'atelier:dupliquer': { ok: true, id: 'atl_essai4' },
      'atelier:supprimer': { ok: true, id: 'atl_essai3' }, 'atelier:analyser': AN, 'atelier:preparer': PR, 'atelier:graduer': GR,
      'atelier:egaliser': { ok: true, pieces: PR.pieces, deplacement: 0.3, ecart: 0 }, 'atelier:restaurer': { ok: true, id: 'atl_essai1' }, 'atelier:exporter': EXP, 'atelier:apercu3d': V3D, identite: IDENTITE,
      // (2026-10-19) le rendu photo de The New Black, vue principale de l aperçu : le barème lu avant toute génération
      'atelier:modele3dPrix': { ok: true, prix: 0.715, credits: 11, fantome: { credits: 1, prix: 0.065 }, modele3d: { credits: 10, prix: 0.65 }, solde: 1136, soldeDollars: 73.84 },
      'atelier:renduPrix': { ok: true, prix: { porte: { standard: { credits: 1, prix: 0.065 }, pro: { credits: 3, prix: 0.195 }, ultra: { credits: 7, prix: 0.455 } }, fantome: { standard: { credits: 1, prix: 0.065 }, pro: { credits: 3, prix: 0.195 }, ultra: { credits: 7, prix: 0.455 } }, plat: { standard: { credits: 1, prix: 0.065 }, pro: { credits: 3, prix: 0.195 }, ultra: { credits: 7, prix: 0.455 } } }, solde: 1147, soldeDollars: 74.56 } };
    var avec = function(o){ var r = {}; Object.keys(gestes).forEach(function(k){ r[k] = gestes[k]; }); Object.keys(o).forEach(function(k){ r[k] = o[k]; }); return r; };
    var vide = JSON.parse(JSON.stringify(D)); vide.modeles = [];
    return [
      { nom: 'bibliothèque garnie', id: '', reponses: avec({ 'atelier:donnees': D, 'atelier:apercu': AP }) },
      { nom: 'bibliothèque vide', id: '', reponses: avec({ 'atelier:donnees': vide, 'atelier:apercu': AP }) },
      { nom: 'nouveau modèle (moteur)', id: 'nouveau', reponses: avec({ 'atelier:donnees': D, 'atelier:apercu': AP }) },
      { nom: 'motif et impression textile', id: 'motif:atl_essai1', reponses: avec({ 'atelier:donnees': DMO, 'atelier:apercu': AP, 'atelier:motifControler': MOC, 'atelier:motifExporter': { ok: false, motif: 'motif_vide' }, 'atelier:motifImage': { ok: false, motif: 'televersement' } }) },
      { nom: 'aperçu 3D', id: '3d:atl_essai1', reponses: avec({ 'atelier:donnees': D, 'atelier:apercu': AP }) },
      // lot 9 : la liste compacte (dates), un modèle protégé par NIP
      { nom: 'bibliothèque en liste, modèle protégé', id: 'liste', reponses: avec({ 'atelier:donnees': (function(){ var d = JSON.parse(JSON.stringify(D)); d.modeles[0].verrouille = true; d.modeles[0].verrouDepuis = '2026-10-17T15:00:00.000Z'; d.superadmin = true; return d; })(), 'atelier:apercu': AP }) },
      // lot 8 : la planche de dessin (croquis technique produit par Atelier.croquisCoeur sur atl_essai1)
      { nom: 'planche de dessin', id: 'planche:atl_essai1', reponses: avec({ 'atelier:donnees': D, 'atelier:apercu': AP, 'atelier:croquis': {"ok":true,"base":"robe","l":122,"h":111.5,"corps":"<g transform=\"translate(30.5 7.5)\"><path d=\"M0 8 C3.9 8 6.5 3.6 6.5 0 L19 4.5 C18.2 11.39 19.9 20.7 25 20.7 L22.5 42 C23.7 50 26.5 56 26.5 62 L26.5 100 L0 100 L-26.5 100 L-26.5 62 C-26.5 56 -23.7 50 -22.5 42 L-25 20.7 C-19.9 20.7 -18.2 11.39 -19 4.5 L-6.5 0 C-6.5 3.6 -3.9 8 0 8 L0 8 Z\" fill=\"#FFFFFF\" stroke=\"#1C1B18\" stroke-width=\"0.18\" stroke-linejoin=\"round\"/><path d=\"M7.95 42 L9.2 28 L10.45 42\" fill=\"none\" stroke=\"#1C1B18\" stroke-width=\"0.1\"/><path d=\"M-7.95 42 L-9.2 28 L-10.45 42\" fill=\"none\" stroke=\"#1C1B18\" stroke-width=\"0.1\"/><path d=\"M-26.5 98.4 L26.5 98.4\" fill=\"none\" stroke=\"#1C1B18\" stroke-width=\"0.1\" stroke-dasharray=\"0.45 0.3\"/><path d=\"M0.05 8.7 L0.81 8.64 L1.59 8.48 L2.33 8.21 L3.02 7.86 L3.66 7.43 L4.25 6.93 L4.79 6.37 L5.28 5.76 L5.71 5.12 L6.1 4.43 L6.42 3.72 L6.7 2.99 L6.91 2.24 L7.07 1.49 L7.17 0.74 L7.2 0.03\" fill=\"none\" stroke=\"#1C1B18\" stroke-width=\"0.1\" stroke-dasharray=\"0.45 0.3\"/><path d=\"M-0.05 8.7 L-0.81 8.64 L-1.59 8.48 L-2.33 8.21 L-3.02 7.86 L-3.66 7.43 L-4.25 6.93 L-4.79 6.37 L-5.28 5.76 L-5.71 5.12 L-6.1 4.43 L-6.42 3.72 L-6.7 2.99 L-6.91 2.24 L-7.07 1.49 L-7.17 0.74 L-7.2 0.03\" fill=\"none\" stroke=\"#1C1B18\" stroke-width=\"0.1\" stroke-dasharray=\"0.45 0.3\"/></g><g transform=\"translate(92.5 7.5)\"><path d=\"M0 2 C3.9 2 6.5 0.9 6.5 0 L19 4 C18.2 11.39 19.75 20.7 24 20.7 L21.5 42 C22.7 50 25.5 56 25.5 62 L25.5 100 L0 100 L-25.5 100 L-25.5 62 C-25.5 56 -22.7 50 -21.5 42 L-24 20.7 C-19.75 20.7 -18.2 11.39 -19 4 L-6.5 0 C-6.5 0.9 -3.9 2 0 2 L0 2 Z\" fill=\"#FFFFFF\" stroke=\"#1C1B18\" stroke-width=\"0.18\" stroke-linejoin=\"round\"/><path d=\"M9.55 42 L10.8 18.7 L12.05 42\" fill=\"none\" stroke=\"#1C1B18\" stroke-width=\"0.1\"/><path d=\"M-9.55 42 L-10.8 18.7 L-12.05 42\" fill=\"none\" stroke=\"#1C1B18\" stroke-width=\"0.1\"/><path d=\"M-25.5 98.4 L25.5 98.4\" fill=\"none\" stroke=\"#1C1B18\" stroke-width=\"0.1\" stroke-dasharray=\"0.45 0.3\"/><path d=\"M0.01 2.7 L0.74 2.69 L1.45 2.65 L2.12 2.59 L2.76 2.51 L3.37 2.41 L3.93 2.29 L4.45 2.15 L4.94 2 L5.38 1.84 L5.78 1.66 L6.14 1.46 L6.45 1.25 L6.73 1.01 L6.96 0.74 L7.13 0.4 L7.19 0.12\" fill=\"none\" stroke=\"#1C1B18\" stroke-width=\"0.1\" stroke-dasharray=\"0.45 0.3\"/><path d=\"M-0.01 2.7 L-0.74 2.69 L-1.45 2.65 L-2.12 2.59 L-2.76 2.51 L-3.37 2.41 L-3.93 2.29 L-4.45 2.15 L-4.94 2 L-5.38 1.84 L-5.78 1.66 L-6.14 1.46 L-6.45 1.25 L-6.73 1.01 L-6.96 0.74 L-7.13 0.4 L-7.19 0.12\" fill=\"none\" stroke=\"#1C1B18\" stroke-width=\"0.1\" stroke-dasharray=\"0.45 0.3\"/><path d=\"M0 2 L0 60\" fill=\"none\" stroke=\"#1C1B18\" stroke-width=\"0.1\" stroke-dasharray=\"0.45 0.3\"/></g><text x=\"30.5\" y=\"6.14\" font-size=\"2.68\" font-family=\"Arial\" text-anchor=\"middle\" fill=\"#3F3A32\" letter-spacing=\"0.2\">DEVANT</text><text x=\"92.5\" y=\"6.14\" font-size=\"2.68\" font-family=\"Arial\" text-anchor=\"middle\" fill=\"#3F3A32\" letter-spacing=\"0.2\">DOS</text>","svg":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 122 111.5\"><g transform=\"translate(30.5 7.5)\"><path d=\"M0 8 C3.9 8 6.5 3.6 6.5 0 L19 4.5 C18.2 11.39 19.9 20.7 25 20.7 L22.5 42 C23.7 50 26.5 56 26.5 62 L26.5 100 L0 100 L-26.5 100 L-26.5 62 C-26.5 56 -23.7 50 -22.5 42 L-25 20.7 C-19.9 20.7 -18.2 11.39 -19 4.5 L-6.5 0 C-6.5 3.6 -3.9 8 0 8 L0 8 Z\" fill=\"#FFFFFF\" stroke=\"#1C1B18\" stroke-width=\"0.18\" stroke-linejoin=\"round\"/><path d=\"M7.95 42 L9.2 28 L10.45 42\" fill=\"none\" stroke=\"#1C1B18\" stroke-width=\"0.1\"/><path d=\"M-7.95 42 L-9.2 28 L-10.45 42\" fill=\"none\" stroke=\"#1C1B18\" stroke-width=\"0.1\"/><path d=\"M-26.5 98.4 L26.5 98.4\" fill=\"none\" stroke=\"#1C1B18\" stroke-width=\"0.1\" stroke-dasharray=\"0.45 0.3\"/><path d=\"M0.05 8.7 L0.81 8.64 L1.59 8.48 L2.33 8.21 L3.02 7.86 L3.66 7.43 L4.25 6.93 L4.79 6.37 L5.28 5.76 L5.71 5.12 L6.1 4.43 L6.42 3.72 L6.7 2.99 L6.91 2.24 L7.07 1.49 L7.17 0.74 L7.2 0.03\" fill=\"none\" stroke=\"#1C1B18\" stroke-width=\"0.1\" stroke-dasharray=\"0.45 0.3\"/><path d=\"M-0.05 8.7 L-0.81 8.64 L-1.59 8.48 L-2.33 8.21 L-3.02 7.86 L-3.66 7.43 L-4.25 6.93 L-4.79 6.37 L-5.28 5.76 L-5.71 5.12 L-6.1 4.43 L-6.42 3.72 L-6.7 2.99 L-6.91 2.24 L-7.07 1.49 L-7.17 0.74 L-7.2 0.03\" fill=\"none\" stroke=\"#1C1B18\" stroke-width=\"0.1\" stroke-dasharray=\"0.45 0.3\"/></g><g transform=\"translate(92.5 7.5)\"><path d=\"M0 2 C3.9 2 6.5 0.9 6.5 0 L19 4 C18.2 11.39 19.75 20.7 24 20.7 L21.5 42 C22.7 50 25.5 56 25.5 62 L25.5 100 L0 100 L-25.5 100 L-25.5 62 C-25.5 56 -22.7 50 -21.5 42 L-24 20.7 C-19.75 20.7 -18.2 11.39 -19 4 L-6.5 0 C-6.5 0.9 -3.9 2 0 2 L0 2 Z\" fill=\"#FFFFFF\" stroke=\"#1C1B18\" stroke-width=\"0.18\" stroke-linejoin=\"round\"/><path d=\"M9.55 42 L10.8 18.7 L12.05 42\" fill=\"none\" stroke=\"#1C1B18\" stroke-width=\"0.1\"/><path d=\"M-9.55 42 L-10.8 18.7 L-12.05 42\" fill=\"none\" stroke=\"#1C1B18\" stroke-width=\"0.1\"/><path d=\"M-25.5 98.4 L25.5 98.4\" fill=\"none\" stroke=\"#1C1B18\" stroke-width=\"0.1\" stroke-dasharray=\"0.45 0.3\"/><path d=\"M0.01 2.7 L0.74 2.69 L1.45 2.65 L2.12 2.59 L2.76 2.51 L3.37 2.41 L3.93 2.29 L4.45 2.15 L4.94 2 L5.38 1.84 L5.78 1.66 L6.14 1.46 L6.45 1.25 L6.73 1.01 L6.96 0.74 L7.13 0.4 L7.19 0.12\" fill=\"none\" stroke=\"#1C1B18\" stroke-width=\"0.1\" stroke-dasharray=\"0.45 0.3\"/><path d=\"M-0.01 2.7 L-0.74 2.69 L-1.45 2.65 L-2.12 2.59 L-2.76 2.51 L-3.37 2.41 L-3.93 2.29 L-4.45 2.15 L-4.94 2 L-5.38 1.84 L-5.78 1.66 L-6.14 1.46 L-6.45 1.25 L-6.73 1.01 L-6.96 0.74 L-7.13 0.4 L-7.19 0.12\" fill=\"none\" stroke=\"#1C1B18\" stroke-width=\"0.1\" stroke-dasharray=\"0.45 0.3\"/><path d=\"M0 2 L0 60\" fill=\"none\" stroke=\"#1C1B18\" stroke-width=\"0.1\" stroke-dasharray=\"0.45 0.3\"/></g><text x=\"30.5\" y=\"6.14\" font-size=\"2.68\" font-family=\"Arial\" text-anchor=\"middle\" fill=\"#3F3A32\" letter-spacing=\"0.2\">DEVANT</text><text x=\"92.5\" y=\"6.14\" font-size=\"2.68\" font-family=\"Arial\" text-anchor=\"middle\" fill=\"#3F3A32\" letter-spacing=\"0.2\">DOS</text></svg>","planche":{"traits":[{"c":"#B4583C","e":0.25,"o":1,"pts":[20,40,24,43,28,41,32,44]}],"note":""}} }) },
      // lot 7 : le patron depuis une photo — la vue de départ (produits avec photos ; l analyse demande une vraie photo)
      { nom: 'patron depuis une photo', id: 'photo', reponses: avec({ 'atelier:donnees': (function(){ var d = JSON.parse(JSON.stringify(D));
        d.produits = [{ id: 'prod_0011', nom: 'Robe ZENXAS', categorie: 'robes', photos: ['https://essai.sandriza/robe-face.jpg', 'https://essai.sandriza/robe-dos.jpg'] },
          { id: 'prod_0012', nom: 'Pantalon Yaolin', categorie: 'pantalons', photos: ['https://essai.sandriza/pantalon.jpg'] }]; return d; })(), 'atelier:apercu': AP,
        'atelier:depuisPhoto': { ok: false, motif: 'fond_non_uni' } }) },
      { nom: 'imprimer et exporter', id: 'impression:atl_essai1', reponses: avec({ 'atelier:donnees': D, 'atelier:apercu': AP }) },
      { nom: 'éditeur de patron', id: 'editeur:atl_essai1', reponses: avec({ 'atelier:donnees': D, 'atelier:apercu': AP }) },
      { nom: 'rôle sans droit', id: '', reponses: { 'atelier:donnees': { ok: false, motif: 'droit' }, identite: IDENTITE } },
    ];
  })(),
  // ── ANALYSES DE FIBRES ET ÉTIQUETTES (2026-10-25) ───────────────────────────
  // ⚠ Formes prises dans assets/js/pont.js du site (fibresDonnees, fibresApercu,
  // fibresPlanche) et dans le moteur assets/js/fibres.js (etiquette, disposition).
  'fibres.js': (function(){
    var ICO = '<svg class="sz-ent-ico" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M3.5 8.5l1.8 10h13.4l1.8-10"/></svg>';
    var ENT = [
      ['lav_froid', 'lavage', 'Laver à la machine à l’eau froide', 'Machine wash cold', ['LAVER À FROID', 'MACHINE WASH COLD']],
      ['lav_main', 'lavage', 'Laver à la main à l’eau froide', 'Hand wash cold', ['LAVER À LA MAIN', 'HAND WASH']],
      ['pas_javel', 'javel', 'Ne pas utiliser de javellisant', 'Do not bleach', ['PAS DE JAVELLISANT', 'DO NOT BLEACH']],
      ['sech_bas', 'sechage', 'Sécher par culbutage à basse température', 'Tumble dry low', ['SÉCHER BASSE TEMP.', 'TUMBLE DRY LOW']],
      ['sech_plat', 'sechage', 'Sécher à plat', 'Dry flat', ['SÉCHER À PLAT', 'DRY FLAT']],
      ['rep_bas', 'repassage', 'Repasser à basse température au besoin', 'Low iron if needed', ['REPASSER À BASSE TEMP.', 'IRON LOW']],
      ['pas_sec', 'sec', 'Ne pas nettoyer à sec', 'Do not dry clean', ['PAS DE NETTOYAGE À SEC', 'DO NOT DRY CLEAN']],
    ].map(function(e){ return { cle: e[0], groupe: e[1], fr: e[2], en: e[3], ico: ICO, court: e[4] }; });
    var GROUPES = [{ cle: 'lavage', fr: 'Lavage', en: 'Washing' }, { cle: 'javel', fr: 'Javellisant', en: 'Bleach' },
      { cle: 'sechage', fr: 'Séchage', en: 'Drying' }, { cle: 'repassage', fr: 'Repassage', en: 'Ironing' }, { cle: 'sec', fr: 'Nettoyage à sec', en: 'Dry cleaning' }];
    var FIB = [['coton', 'Coton', 'Cotton'], ['lin', 'Lin', 'Linen'], ['laine', 'Laine', 'Wool'], ['soie', 'Soie', 'Silk'], ['viscose', 'Viscose', 'Viscose'],
      ['polyester', 'Polyester', 'Polyester'], ['nylon', 'Nylon', 'Nylon'], ['elasthanne', 'Élasthanne', 'Spandex']].map(function(f){ return { cle: f[0], fr: f[1], en: f[2] }; });
    var PAYS = [{ cle: 'CN', nom: 'Chine', nomEn: 'China', fr: 'Fait en Chine', en: 'Made in China' }, { cle: 'VN', nom: 'Vietnam', nomEn: 'Vietnam', fr: 'Fait au Vietnam', en: 'Made in Vietnam' }];
    // (2026-11-17) le vinyle thermocollant remplace le papier : fond = le tissu de l aperçu, encre = le vinyle.
    var FONDS = [{ cle: 'fonce', nom: 'Vêtement foncé', papier: 'Vinyle blanc', miroir: false, fond: '#2B2B2E', encre: '#FFFFFF' },
      { cle: 'pale', nom: 'Vêtement pâle', papier: 'Vinyle noir', miroir: false, fond: '#ECE6DD', encre: '#111111' }];
    var LECT = { morphologie: 'Fibres plates en ruban, tordues à intervalles irréguliers ; aucune écaille.', parois: 'Parois épaisses, lumen affaissé ; 12 à 20 µm.',
      comparaison: 'Correspond au coton ; pas d’écailles (laine), pas de nœuds (lin).', estimation: 'Matière principale visible : coton. Quelques fibres lisses : élasthanne possible.',
      principale: 'coton', confiance: 'elevee', possibles: ['elasthanne'], modele: 'claude-sonnet-5', cout: 0.0142, le: '2026-10-25T14:10:00.000Z' };
    var A = function(id, no, o){ return Object.assign({ id: id, no: no, etat: 'confirmee', resume: '95 % coton, 5 % élasthanne', lecture: LECT,
      composition: [{ fibre: 'coton', pct: 95 }, { fibre: 'elasthanne', pct: 5 }], entretien: ['lav_froid', 'pas_javel', 'sech_bas', 'rep_bas', 'pas_sec'],
      fond: 'fonce', pays: 'CN', produitId: 'prod_0007', produit: { id: 'prod_0007', nom: 'Robe ZENXAS', ref: 'ROB-0007', tailles: ['S', 'M', 'L'] }, produitAbsent: false,
      nomProvisoire: '', remarque: 'Fiche fournisseur 95/5', impressions: [{ le: '2026-10-24T18:00:00.000Z', n: 8, par: 'Brigitte Brousseau', tailles: { S: 3, M: 3, L: 2 } }],
      imprime: 8, creeLe: '2026-10-22T15:00:00.000Z', creePar: 'Brigitte Brousseau', majLe: '2026-10-24T18:00:00.000Z' }, o || {}); };
    var LISTE = [
      A('fib_1', 'AF-0012'),
      A('fib_2', 'AF-0011', { resume: '100 % polyester', composition: [{ fibre: 'polyester', pct: 100 }], fond: 'pale', pays: 'VN', produitId: '', produit: null,
        nomProvisoire: 'Blouse Lina à venir', remarque: 'Arrivage nov., 40 pièces', impressions: [], imprime: 0, entretien: ['lav_main', 'pas_javel', 'sech_plat', 'rep_bas'] }),
      A('fib_3', 'AF-0010', { etat: 'a_confirmer', resume: '', composition: [], produitId: '', produit: null, nomProvisoire: 'Jupe plissée noire',
        remarque: 'Nylon ou polyester ? Demander la fiche', impressions: [], imprime: 0,
        lecture: { morphologie: 'Cylindres lisses, diamètre régulier.', parois: 'Parois minces.', comparaison: 'Synthétique : la surface ne tranche pas entre nylon et polyester.',
          estimation: 'Synthétique lisse, nylon ou polyester.', principale: 'polyester', confiance: 'faible', possibles: ['nylon'], modele: 'claude-sonnet-5', cout: 0.0131, le: '2026-10-25T13:00:00.000Z' } }),
      A('fib_4', 'AF-0009', { resume: '70 % laine, 30 % nylon', composition: [{ fibre: 'laine', pct: 70 }, { fibre: 'nylon', pct: 30 }], produitAbsent: true, imprime: 21 }),
    ];
    var HIST = { total: 29, ceMois: 29, planches: 2, liste: [
      { id: 'imp_2', le: '2026-10-24T18:00:00.000Z', par: 'Brigitte Brousseau', mode: 'vinyle', feuilles: { fonce: 1, pale: 0 }, total: 8,
        lignes: [{ analyseId: 'fib_1', no: 'AF-0012', nom: 'Robe ZENXAS', resume: '95 % coton, 5 % élasthanne', taille: 'S', n: 3, rattache: true, supprimee: false },
          { analyseId: 'fib_1', no: 'AF-0012', nom: 'Robe ZENXAS', resume: '95 % coton, 5 % élasthanne', taille: 'M', n: 5, rattache: true, supprimee: false }] },
      { id: 'imp_1', le: '2026-10-20T15:30:00.000Z', par: 'Brigitte Brousseau', mode: 'ciseaux', feuilles: { fonce: 1, pale: 0 }, total: 21,
        lignes: [{ analyseId: 'fib_x', no: 'AF-0003', nom: 'Cardigan crème', resume: '70 % laine, 30 % nylon', taille: '', n: 21, rattache: false, supprimee: true }] } ] };
    var donnees = function(liste, o){
      return Object.assign({ ok: true, analyses: liste, fibres: FIB, pays: PAYS, paysDefaut: 'CN', fonds: FONDS,
        modes: [{ cle: 'vinyle', nom: 'Cricut — vinyle thermocollant', parFeuille: 24 }], etiquette: { l: 60, h: 40 },
        entretien: ENT, entretienGroupes: GROUPES, ca: { numero: '', manquant: true, gabarit: 'xxxxxxx' }, historique: HIST,
        peutAjouter: true, peutModifier: true, peutSupprimer: true }, o || {});
    };
    var ETQ = function(fond){ return { ok: true, motif: '', fond: fond, couleurFond: fond === 'pale' ? '#ECE6DD' : '#2B2B2E', couleurEncre: fond === 'pale' ? '#111111' : '#FFFFFF',
      miroir: false, taille: 'M', compo: ['95 % COTON / COTTON', '5 % ÉLASTHANNE / SPANDEX'],
      soins: ['LAVER À FROID · MACHINE WASH COLD', 'SÉCHER BASSE TEMP. · TUMBLE DRY LOW', 'REPASSER À BASSE TEMP. · IRON LOW'],
      symboles: ['lav_froid', 'pas_javel', 'sech_bas', 'rep_bas', 'pas_sec'], pays: 'FAIT EN CHINE / MADE IN CHINA', identite: 'SANDRIZA · CA xxxxxxx', caManquant: true,
      // « AF0012 », encodé par Barcode.code128Modules (assets/js/barcode.js du site), sans zone de silence
      code: 'AF0012', modules: 90, barres: [[0,2],[3,1],[6,1],[11,1],[13,1],[17,2],[22,1],[26,2],[31,1],[33,1],[35,3],[39,4],[44,2],[47,2],[51,2],[55,1],[57,2],[61,3],[66,3],[70,1],[74,2],[77,2],[82,3],[86,1],[88,2]] }; };
    // (2026-11-22) La feuille de vinyle de 30,5 × 30,5 cm : 4 × 6 = 24 étiquettes (forme rendue par assets/js/fibres.js).
    var cases = []; for (var r = 0; r < 6; r++) for (var c = 0; c < 4; c++) cases.push({ x: c * 66, y: r * 45 });
    var PLANCHE = { ok: true, mode: 'vinyle', caManquant: true, invalides: [],
      disposition: { mode: 'vinyle', cols: 4, rangs: 6, parFeuille: 24, page: { l: 258, h: 265 }, etiquette: { l: 60, h: 40 }, cases: cases, zone: { l: 305, h: 305 } },
      feuilles: [
        { fond: 'fonce', miroir: false, papier: 'Vinyle blanc', utilisees: [0], cases: cases.map(function(x, i){ return i === 0 || i > 8 ? null : { id: 'fib_1', taille: 'M', etiquette: ETQ('fonce') }; }) },
        { fond: 'pale', miroir: false, papier: 'Vinyle noir', utilisees: [], cases: cases.map(function(x, i){ return i > 3 ? null : { id: 'fib_2', taille: '', etiquette: ETQ('pale') }; }) },
      ] };
    var GARNI = donnees(LISTE);
    var rep = function(d){
      return { 'fibres:donnees': d, identite: IDENTITE,
        'fibres:apercu': { ok: true, composition: { ok: true, motif: '', total: 100 }, etiquette: ETQ('fonce'), propose: ['lav_froid', 'pas_javel', 'sech_bas', 'rep_bas'] },
        'fibres:produits': { ok: true, total: 1, produits: [{ id: 'prod_0007', nom: 'Robe ZENXAS', ref: 'ROB-0007', tailles: ['S', 'M', 'L'] }] },
        'fibres:planche': PLANCHE,
        'fibres:analyser': { ok: true, lecture: LECT, budget: { plafond: 500, depense: 12.4 } },
        'fibres:ecrire': { ok: true, id: 'fib_5', no: 'AF-0013', fiche: null, n: 0 },
        'fibres:supprimer': { ok: true, id: '', no: '', fiche: null, n: 0 },
        'fibres:imprimee': { ok: true, id: '', no: '', fiche: null, n: 13 },
        'fibres:etiquetteTemp': { ok: true, imprimante: 'Phomemo D245BT' },
        'fibres:reserver': { ok: true, id: 'fib_6', no: 'AF-0014', fiche: null, n: 0 },
        'fibres:scanner': { ok: true, id: 'fib_1', no: 'AF-0012' } };
    };
    var cas = function(nom, id, d, exige){ return { nom: nom, id: id, reponses: rep(d), exige: exige }; };
    return [
      cas('banque garnie (confirmée, provisoire, à confirmer, produit disparu)', '', GARNI,
        ['data-coche="fib_1"', 'data-ana="fib_3"', 'data-act="historique"', 'id="cv-choix"', 'id="f-scan"', 'data-temp="fib_1"']),
      cas('banque vide — appel à la première analyse', '', donnees([], { historique: { total: 0, ceMois: 0, planches: 0, liste: [] } }), ['data-act="nouvelle"']),
      cas('nouvelle analyse — étape 1 (dépôt des photos)', 'nouvelle', GARNI, ['id="f-depot"', 'id="f-lire"', 'id="f-ok"', 'id="f-suiv"', 'aria-current="step"']),
      cas('analyse ouverte — étape 1 (lecture de l’IA)', 'modifier', GARNI, ['id="f-utiliser"', 'id="cv-form"']),
      // SA RÈGLE DES 95 % : une lecture à 72 % → l encadré, la raison, le conseil, la seconde analyse.
      cas('analyse non concluante — 72 %, fibres mixtes, seconde analyse', 'modifier', donnees([A('fib_5', 'AF-0013', { etat: 'a_confirmer', resume: '100 % fibres mixtes',
        composition: [{ fibre: 'mixte', pct: 100 }], entretien: ['lav_froid', 'pas_javel', 'sech_bas', 'rep_bas'], impressions: [], imprime: 0,
        tentatives: [Object.assign({}, LECT, { certitude: 64, concluante: false, raison: 'Tissage trop serré.', conseil: 'Une fibre isolée.' })],
        lecture: Object.assign({}, LECT, { certitude: 72, concluante: false, possibles: ['polyester'],
          raison: 'La surface tissée est trop serrée : les fibres se chevauchent, ni leur section ni leurs parois ne sont visibles.',
          conseil: 'Prélever une fibre au ruban adhésif, la poser seule dans une goutte de glycérine sous lamelle, en lumière rasante.',
          corriger: [{ geste: 'Centrez la fibre dans le champ', pourquoi: 'elle touche le bord : son diamètre ne se mesure pas.' },
            { geste: 'Coupez la fibre net au rasoir', pourquoi: 'la coupe montre la section (trilobée, ronde, en haricot).' },
            { geste: 'Chassez les bulles d’air en appuyant sur la lame', pourquoi: 'deux bulles masquent les parois.' }] }) })]),
        ['class="nonconcl"', 'id="f-seconde"', '72 % (seuil 95 %)', '1 lecture(s) précédente(s) gardée(s)', 'class="corriger"', 'Coupez la fibre net au rasoir']),
      cas('analyse ouverte — étape 2 (composition, entretien)', 'composition', GARNI, ['data-soin="lav_froid"', 'id="f-pct-0"', 'id="f-prec"']),
      cas('analyse ouverte — étape 3 (produit, étiquette)', 'produit', GARNI, ['data-mode="provisoire"', 'id="f-pays"', 'data-fond="pale"']),
      cas('planche (deux papiers, CA manquant)', 'planche', GARNI, ['id="pl-export"', 'id="cv-plan"', 'data-vue="1"', 'id="pl-fisc"']),
      cas('planche avec le numéro CA', 'planche', donnees(LISTE, { ca: { numero: '12345', manquant: false, gabarit: 'xxxxxxx' } }), ['id="pl-export"']),
      cas('historique d’impression', 'historique', GARNI, ['étiquettes imprimées en tout', 'class="imp"']),
      cas('lecture seule', '', donnees(LISTE, { peutAjouter: false, peutModifier: false, peutSupprimer: false }), ['class="avis"']),
      { nom: 'module des analyses absent', id: '', reponses: { 'fibres:donnees': { ok: false, motif: 'indisponible' }, identite: IDENTITE } },
    ];
  })(),

  // ── RAPPORTS D'ENCAN (2026-10-25, lot 4) ───────────────────────────────────
  // ⚠ Forme rendue par encanrapports:donnees (assets/js/pont.js) = EncanRapports.calculer (assets/js/encanrapports.js).
  // (8.29.0) La seconde vie : trois reprises (demandée, acceptée, créditée) et les deux sections réglées.
  'secondevie.js': {
    'secondevie:donnees': { ok: true, filtre: 'ouvertes', enAttente: 1, peutTraiter: true, peutRegler: true,
      cfg: { reprise: { actif: true, pctMax: 15, conditions: 'Vêtement acheté chez Sandriza, propre, sans tache ni accroc.', conditionsEN: 'An item bought from Sandriza, clean, with no stains or tears.' },
             secondeMain: { actif: true, titre: 'Seconde main', titreEN: 'Pre-loved', texte: 'Des pièces déjà aimées, vérifiées et remises en vente.', texteEN: 'Pieces loved before, checked and back on sale.' } },
      reprises: [
        { id: 'rp_0000000000000001', statut: 'demandee', client: 'Marie Tremblay', commande: 'CMD-0002-22010', nom: 'Robe cintrée', taille: 'M', couleur: 'Noir', etat: 'tresbon',
          note: 'Portée deux fois, lavée à la main. Aucun défaut.', base: 129.95, pctMax: 15, offreMax: 19.49, offre: null, motif: '', creditNumber: '', creeLe: '2026-11-04T15:00:00.000Z', image: '' },
        { id: 'rp_0000000000000002', statut: 'acceptee', client: 'Julie Gagnon', commande: 'CMD-0002-21998', nom: 'Chemisier de soie à manches bouffantes et col lavallière', taille: 'P', couleur: 'Ivoire', etat: 'neuf',
          note: '', base: 89.95, pctMax: 15, offreMax: 13.49, offre: 12, motif: '', creditNumber: '', creeLe: '2026-11-02T10:00:00.000Z', image: '' },
      ] },
    'secondevie:traiter': { ok: true, reprise: {} }, 'secondevie:regler': { ok: true },
  },
  // (8.33.0) L'import de produits fournisseurs : un fournisseur configuré (vêtements), un sans site ; quatre fiches —
  // à vérifier (la première, choisie à l'ouverture, avec une taille et une couleur inconnues), à choisir, introuvable, créée.
  'import.js': (function(){
    var I = function(c){ return 'data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 30 40%22><rect width=%2230%22 height=%2240%22 fill=%22%23c%22/></svg>'.replace('%23c', '%23' + c); };
    var IMGS = [I('8a6f5a'), I('b59c86'), I('5d4a3d'), I('cdb7a2'), I('3f342b'), I('9d8270'), I('e3d3c4')];
    var CTX = { ok: true, peutCreer: true, peutConfigurer: true, peutPhotos: true, peutAjouterFournisseur: true,
      fournisseurs: [
        { id: 'sup_0001', nom: 'Atelier Rivière', configure: true, site: 'https://atelier-riviere.ca', type: 'vetements', recherche: '', majoration: 2.2 },
        { id: 'sup_0003', nom: 'Maison Belle-Rive', configure: true, site: 'https://maisonbellerive.ca', type: 'accessoires', recherche: '', majoration: 2.5 },
        { id: 'sup_0004', nom: 'Chaussures Desjardins & fils', configure: true, site: 'https://chaussures-desjardins.com', type: 'chaussures', recherche: '', majoration: 2 },
        { id: 'sup_0002', nom: 'Bijoux Laurentides', configure: false, site: '', type: '', recherche: '', majoration: 2 } ],
      familles: [{ cle: 'vetements', libelle: 'Vêtements' }, { cle: 'accessoires', libelle: 'Accessoires' }, { cle: 'chaussures', libelle: 'Chaussures' }, { cle: 'mixte', libelle: 'Vêtements et accessoires' }],
      categories: [{ cle: 'robes', libelle: 'Robes', famille: 'vetements' }, { cle: 'hauts', libelle: 'Hauts & Blouses', famille: 'vetements' },
        { cle: 'manteaux', libelle: 'Manteaux & Vestes', famille: 'vetements' }, { cle: 'accessoires', libelle: 'Accessoires', famille: 'accessoires' }] };
    var F = [
      { id: 'imp_aaaa1', fournisseurId: 'sup_0001', fournisseurNom: 'Atelier Rivière', recherche: 'Robe Mila', categorie: 'robes', enLigne: false, statut: 'a_verifier',
        candidats: [], choisi: 'https://atelier-riviere.ca/products/robe-mila-fleurie',
        fiche: { url: 'https://atelier-riviere.ca/products/robe-mila-fleurie', plateforme: 'shopify', nom: 'Robe Mila fleurie à manches bouffantes et taille smockée', marque: 'Atelier Rivière', ref: 'AR-2291',
          description: 'Robe mi-longue en viscose fleurie, manches bouffantes, taille smockée et volant à l’ourlet. Doublée.' + String.fromCharCode(10) + '• Coupe ample' + String.fromCharCode(10) + '• Lavable à la main',
          // (8.33.2) en dollars US, converti, avec ses paliers de quantité, et traduit du chinois
          prixFournisseur: 30.5, devise: 'USD', taux: 1.3912, tauxDate: '2026-11-16', cout: 42.43, prix: 93.99,
          paliers: [{ min: 1, max: 9, prix: 30.5, cout: 42.43, economie: 0 }, { min: 10, max: 29, prix: 29.4, cout: 40.9, economie: 3.6 }, { min: 30, max: null, prix: 28.1, cout: 39.09, economie: 7.9 }],
          qteMin: 1, alerte: { min: 30, prix: 28.1, cout: 39.09, economie: 7.9 }, langue: 'zh', traduit: 'zh', nomOriginal: '法式碎花泡泡袖连衣裙 收腰', tailles: ['XS', 'S', 'M', 'L'], taillesInconnues: ['XXXL'], couleurs: ['Rose', 'Noir'], couleursInconnues: ['Terracotta'],
          composition: '100 % viscose', compositionSure: true, anglais: false, images: IMGS, photos: [IMGS[0], IMGS[2], IMGS[1]] },
        manquants: ['poids', 'stock'], cree: '2026-11-17T15:00:00.000Z', maj: '2026-11-17T15:02:00.000Z' },
      { id: 'imp_aaaa2', fournisseurId: 'sup_0001', fournisseurNom: 'Atelier Rivière', recherche: 'chemisier lin', categorie: 'hauts', enLigne: false, statut: 'plusieurs',
        candidats: [{ url: 'https://atelier-riviere.ca/products/a', titre: 'Chemisier en lin ivoire', image: IMGS[3], prix: 38, score: 0.82 },
          { url: 'https://atelier-riviere.ca/products/b', titre: 'Chemisier en lin sauge à poche', image: IMGS[5], prix: 41, score: 0.8 },
          { url: 'https://atelier-riviere.ca/products/c', titre: 'Chemise de lin oversize', image: IMGS[4], prix: 45, score: 0.66 }],
        fiche: null, manquants: ['photo', 'cout', 'prix', 'tailles', 'couleurs', 'poids', 'stock'], cree: '2026-11-17T15:00:00.000Z', maj: '2026-11-17T15:01:00.000Z' },
      { id: 'imp_aaaa3', fournisseurId: 'sup_0001', fournisseurNom: 'Atelier Rivière', recherche: 'Jupe Odile', categorie: 'robes', enLigne: false, statut: 'introuvable',
        candidats: [], fiche: null, manquants: [], cree: '2026-11-17T15:00:00.000Z', maj: '2026-11-17T15:00:30.000Z' },
      { id: 'imp_aaaa4', fournisseurId: 'sup_0001', fournisseurNom: 'Atelier Rivière', recherche: 'Cardigan', categorie: 'hauts', enLigne: true, statut: 'creee',
        produitId: 'p_0009', produitNom: 'Cardigan côtelé crème', photosCopiees: 3,
        fiche: { nom: 'Cardigan côtelé crème', images: [IMGS[6]], photos: [IMGS[6]] }, manquants: [], cree: '2026-11-16T15:00:00.000Z', maj: '2026-11-16T15:00:00.000Z' } ];
    var rep = function(fiches){ return { 'import:contexte': CTX, 'import:fiches': { ok: true, fiches: fiches, total: fiches.length },
      'import:preparer': { ok: true, fiche: F[0] }, 'import:modifier': { ok: true, fiche: F[0] }, 'import:retirer': { ok: true },
      'import:ouvrir': { ok: true }, identite: IDENTITE,
      'import:estimer': { ok: true, majoration: 2.2, estimations: [{ devise: 'USD', prixFournisseur: 6.92, taux: 1.3912, tauxDate: '2026-11-16', cout: 9.63, prix: 21.99,
        paliers: [{ min: 1, max: 9, prix: 6.92, cout: 9.63, economie: 0 }, { min: 30, max: null, prix: 6.51, cout: 9.06, economie: 5.9 }], qteMin: 1, alerte: { min: 30, prix: 6.51, cout: 9.06, economie: 5.9 } }] },
      'import:traduire': { ok: true, traductions: ['Robe Mila fleurie à manches bouffantes', null, null, null, null] } }; };
    return [ { nom: 'quatre fiches', id: '', reponses: rep(F) }, { nom: 'aucune fiche', id: '', reponses: rep([]) } ];
  })(),
  // (8.29.0) L'analyse des produits : deux variantes à commander (une en précommande, une sans fournisseur) et une
  // rentabilité avec un produit sans coût d'achat et une marge négative.
  'analyse.js': {
    'analyse:reappro': { ok: true, jours: 90, delai: 14, couverture: 30, peutCommander: true,
      resume: { variantes: 3, ruptures: 1, unites: 17, cout: 412.5 },
      lignes: [
        { productId: 'p_0001', cle: 'G-Noir', nom: 'Robe cintrée', sku: 'ROB-0001-G-NOI', taille: 'G', couleur: 'Noir', vendus: 12, parJour: 0.13, stock: -3, enCommande: 0, joursRestants: null, urgence: 'rupture', quantite: 9, cout: 48, fournisseurId: 'sup_0001', precommande: true },
        { productId: 'p_0002', cle: 'M-Ivoire', nom: 'Chemisier de soie à manches bouffantes et col lavallière', sku: 'HAU-0007-M-IVO', taille: 'M', couleur: 'Ivoire', vendus: 9, parJour: 0.1, stock: 2, enCommande: 1, joursRestants: 20, urgence: 'bientot', quantite: 3, cout: 22.5, fournisseurId: 'sup_0001', precommande: false },
        { productId: 'p_0003', cle: 'P-Camel', nom: 'Manteau long en laine', sku: 'MAN-0003-P-CAM', taille: 'P', couleur: 'Camel', vendus: 6, parJour: 0.07, stock: 1, enCommande: 0, joursRestants: 15, urgence: 'urgent', quantite: 5, cout: 0, fournisseurId: '', precommande: false },
      ],
      groupes: [ { fournisseurId: 'sup_0001', fournisseurNom: 'Tissus Laurentides', lignes: [], total: 499.5, unites: 12 },
                 { fournisseurId: '', fournisseurNom: '', lignes: [], total: 0, unites: 5 } ] },
    'analyse:rentabilite': { ok: true, jours: 90, csv: 'Produit;SKU',
      produits: [
        { productId: 'p_0001', nom: 'Robe cintrée', sku: 'ROB-0001', actif: true, sansCout: false, unites: 18, retours: 2, brut: 2339.1, rabais: 120.4, rembourse: 246.5, revenu: 1972.2, coutUnitaire: 48, cout: 768, marge: 1204.2, margePct: 61.1, tauxRetour: 11.1 },
        { productId: 'p_0002', nom: 'Chemisier de soie à manches bouffantes et col lavallière', sku: 'HAU-0007', actif: true, sansCout: false, unites: 4, retours: 3, brut: 359.8, rabais: 0, rembourse: 269.85, revenu: 89.95, coutUnitaire: 120, cout: 120, marge: -30.05, margePct: -33.4, tauxRetour: 75 },
        { productId: 'p_0003', nom: 'Manteau long en laine', sku: 'MAN-0003', actif: false, sansCout: true, unites: 2, retours: 0, brut: 498, rabais: 24.9, rembourse: 0, revenu: 473.1, coutUnitaire: 0, cout: 0, marge: null, margePct: null, tauxRetour: 0 },
      ],
      total: { produits: 3, unites: 24, brut: 3196.9, rabais: 145.3, rembourse: 516.35, revenu: 2535.25, cout: 888, marge: 1174.15, margePct: 46.3, sansCout: 1 } },
    'bc:creerGroupes': { ok: true, faits: [{ id: 'bc_1', numero: 'BCF-2026-0012', fournisseur: 'Tissus Laurentides' }], refus: [] },
  },
  // (8.28.0) Les questions sur les produits : trois en attente (une longue), une publiée, et les droits complets.
  'questions.js': {
    'questions:donnees': { ok: true, filtre: 'attente', comptes: { attente: 3, publiee: 1, masquee: 0, toutes: 4 },
      peutEcrire: true, peutSupprimer: true,
      questions: [
        { id: 'q_01', statut: 'attente', avisPossible: true, avise: '', question: 'Est-ce que la robe est doublée ? Je la voudrais pour un mariage en octobre.', nom: 'Julie',
          produit: 'Robe cintrée', sku: 'ROB-0001', image: '', creeLe: '2026-11-03T14:20:00.000Z', reponse: '', reponduLe: '', reponduPar: '' },
        { id: 'q_02', statut: 'attente', question: 'Bonjour, je porte habituellement un 8 dans les marques européennes et un M chez la plupart des boutiques québécoises : quelle taille me conseillez-vous pour ce chemisier, qui semble assez ajusté aux épaules sur les photos ?', nom: 'Anne-Marie',
          produit: 'Chemisier de soie', sku: 'HAU-0007', image: '', creeLe: '2026-11-04T09:05:00.000Z', reponse: 'Nous conseillons le M.', reponduLe: '', reponduPar: '' },
        { id: 'q_03', statut: 'attente', question: 'Va-t-il revenir en noir ?', nom: 'Sophie',
          produit: 'Manteau long en laine', sku: 'MAN-0003', image: '', creeLe: '2026-11-05T08:00:00.000Z', reponse: '', reponduLe: '', reponduPar: '' },
      ] },
    'questions:repondre': { ok: true }, 'questions:statut': { ok: true }, 'questions:supprimer': { ok: true },
  },
  'encan-rapports.js': (function(){
    var T0 = Date.UTC(2026, 9, 24, 23, 0, 0), H = 3600000;
    var rap = function(id, debut, o){
      return Object.assign({ id: id, essai: false, debut: debut, fin: debut + 1.5 * H,
        deroulement: { debut: debut, fin: debut + 1.5 * H, dureeMin: 90, articles: 14, articlesDistincts: 12, adjuges: 11, sansOffre: 2, remisEnVente: 1,
          offres: 63, offresRefusees: 18, commentaires: 1240, parMinute: 13.8, parSource: { direct: 1210, manuel: 30, essai: 0 }, gagneEcrits: 3,
          pseudos: 214, bloques: ['@troll_qc'], offresParArticle: 4.5, hausseMoyenne: 46.2 },
        argent: { ventes: 11, payees: 8, attente: 2, expirees: 1, annulees: 0, adjugeTotal: 412, adjugePaye: 318, encaisse: 452.37, livraison: 96,
          enAttente: 70, tauxPaiement: 88.9, panierMoyen: 39.75, delaiPaiementMin: 42 },
        acheteuses: { gagnantes: 9, nouvelles: 6, habituees: 3, jamaisPaye: ['@cleo.m'],
          liste: [{ pseudo: '@dina', gagnes: 3, payes: 3, montant: 121, attente: 0, perdus: 0, habituee: true },
            { pseudo: '@ana_b', gagnes: 2, payes: 2, montant: 64, attente: 0, perdus: 0, habituee: false },
            { pseudo: '@cleo.m', gagnes: 1, payes: 0, montant: 0, attente: 0, perdus: 1, habituee: false }] },
        detail: [
          { nom: 'Robe ZENXAS', variante: 'M · Noir', depart: 20, adjuge: 34, pseudo: '@dina', offres: 7, relances: 0, issue: 'vendu', debut: debut, vente: { statut: 'payee', total: 49.9, commande: 'CMD-0002-22190' } },
          { nom: 'Blouse Lina', variante: 'S', depart: 15, adjuge: 22, pseudo: '@ana_b', offres: 4, relances: 1, issue: 'adjuge', debut: debut, vente: { statut: 'attente', total: 0, commande: '' } },
          { nom: 'Gilet bleu', variante: 'L', depart: 30, adjuge: 0, pseudo: '', offres: 0, relances: 3, issue: 'annule', debut: debut, vente: null },
          { nom: 'Jupe plissée', variante: '', depart: 18, adjuge: 25, pseudo: '@cleo.m', offres: 5, relances: 0, issue: 'remis', debut: debut, vente: { statut: 'expiree', total: 0, commande: '' } },
        ] }, o || {});
    };
    var LISTE = [rap('se_b', T0), rap('se_a', T0 - 7 * 24 * H, { essai: true }), rap('se_c', T0 - 30 * 24 * H)];
    var donnees = function(seances){ return { ok: true, seances: seances, horsSeance: 2, csv: '﻿Date;Début\r\n', colonnes: ['Date', 'Début'] }; };
    var rep = function(d){ return { 'encanrapports:donnees': d, identite: IDENTITE }; };
    var cas = function(nom, id, d, exige){ return { nom: nom, id: id, reponses: rep(d), exige: exige }; };
    return [
      cas('séances (déroulement)', '', donnees(LISTE), ['data-se="se_b"', 'data-onglet="argent"', 'id="r-csv"', 'Offres retenues']),
      cas('volet argent', 'argent', donnees(LISTE), ['Encaissé (livraison et taxes comprises)']),
      cas('volet acheteuses', 'acheteuses', donnees(LISTE), ['@dina', 'habituée']),
      cas('volet articles', 'articles', donnees(LISTE), ['Robe ZENXAS', 'Départ › adjugé']),
      cas('aucune séance', '', donnees([]), ['Aucune séance pour l’instant']),
      { nom: 'droit refusé', id: '', reponses: { 'encanrapports:donnees': { ok: false, motif: 'droit' }, identite: IDENTITE } },
    ];
  })(),

  /* (2026-11-20) Objectifs et défis : mesures, genres et catégories copiés mot pour mot de assets/js/objectifs.js. */
  'objectifs.js': (function(){
    var MES = [ { cle: 'ventes', nom: 'Ventes (avant taxes)', unite: '$' }, { cle: 'commandes', nom: 'Nombre de commandes', unite: '' },
      { cle: 'articles', nom: 'Articles vendus', unite: '' }, { cle: 'comptoir', nom: 'Ventes au comptoir', unite: '$' },
      { cle: 'panier', nom: 'Panier moyen', unite: '$' }, { cle: 'clients', nom: 'Nouveaux clients', unite: '' } ];
    var GEN = [ { cle: 'objectif', nom: 'Objectif' }, { cle: 'defi', nom: 'Défi d’équipe' } ];
    var CAT = [ { cle: '', nom: 'Toutes les catégories' }, { cle: 'robes', nom: 'Robes' }, { cle: 'hauts', nom: 'Hauts' }, { cle: 'pantalons', nom: 'Pantalons' },
      { cle: 'jupes', nom: 'Jupes' }, { cle: 'manteaux', nom: 'Manteaux' }, { cle: 'chaussures', nom: 'Chaussures' }, { cle: 'accessoires', nom: 'Accessoires' } ];
    var PROPS = [ { cle: 'mois', titre: 'Ventes du mois', genre: 'objectif', mesure: 'ventes', cible: 25000, debut: '2026-11-01', fin: '2026-11-30' },
      { cle: 'semaine', titre: 'Commandes de la semaine', genre: 'objectif', mesure: 'commandes', cible: 20, debut: '2026-11-16', fin: '2026-11-22' },
      { cle: 'accessoires', titre: '10 accessoires vendus', genre: 'defi', mesure: 'articles', categorie: 'accessoires', cible: 10, debut: '2026-11-16', fin: '2026-11-22' } ];
    var jours = function(n, v){ var a = []; for (var i = 0; i < n; i++) a.push(v[i % v.length]); return a; };
    var LISTE = [
      { id: 'obj_a1', titre: 'Ventes de novembre', genre: 'objectif', mesure: 'ventes', cible: 25000, debut: '2026-11-01', fin: '2026-11-30', categorie: '', note: '', epingle: true, actif: true,
        valeur: 18400, parJour: jours(30, [820, 1040, 640, 900, 1210, 980, 760]), pct: 73.6, statut: 'enavance', joursTotal: 30, joursEcoules: 20, joursRestants: 10, reste: 6600, rythme: 660, attendu: 16666.67 },
      { id: 'obj_a2', titre: 'Commandes de la semaine', genre: 'objectif', mesure: 'commandes', cible: 20, debut: '2026-11-16', fin: '2026-11-22', categorie: '', note: '', epingle: false, actif: true,
        valeur: 9, parJour: [2, 1, 3, 2, 1, 0, 0], pct: 45, statut: 'enretard', joursTotal: 7, joursEcoules: 5, joursRestants: 2, reste: 11, rythme: 5.5, attendu: 14.29 },
      { id: 'obj_a3', titre: '10 accessoires en ajout à une robe', genre: 'defi', mesure: 'articles', cible: 10, debut: '2026-11-16', fin: '2026-11-22', categorie: 'accessoires', note: 'Proposer un foulard ou une ceinture à chaque robe vendue.', epingle: false, actif: true,
        valeur: 10, parJour: [2, 3, 1, 2, 2, 0, 0], pct: 100, statut: 'atteint', joursTotal: 7, joursEcoules: 5, joursRestants: 2, reste: 0, rythme: 0, attendu: 7.14 },
      { id: 'obj_a4', titre: 'Panier moyen des fêtes', genre: 'objectif', mesure: 'panier', cible: 180, debut: '2026-12-01', fin: '2026-12-24', categorie: '', note: '', epingle: false, actif: true,
        valeur: 0, parJour: [], pct: 0, statut: 'avenir', joursTotal: 24, joursEcoules: 0, joursRestants: 24, reste: 180, rythme: 0, attendu: 0 },
      { id: 'obj_a5', titre: 'Ventes d’octobre', genre: 'objectif', mesure: 'ventes', cible: 22000, debut: '2026-10-01', fin: '2026-10-31', categorie: '', note: '', epingle: false, actif: true,
        valeur: 20480, parJour: jours(31, [640, 720, 580, 700]), pct: 93.1, statut: 'manque', joursTotal: 31, joursEcoules: 31, joursRestants: 0, reste: 1520, rythme: 0, attendu: 22000 } ];
    var donnees = function(liste, droits){
      return Object.assign({ ok: true, aujourdhui: '2026-11-20', objectifs: liste, mesures: MES, genres: GEN, categories: CAT, propositions: PROPS, peutEcrire: true }, droits || {});
    };
    var rep = function(d){
      return { 'objectifs:donnees': d, identite: IDENTITE,
        'objectifs:etat': { ok: true, aujourdhui: '2026-11-20', principal: LISTE[0], mesures: MES },
        'objectifs:ecrire': { ok: true, id: 'obj_a9' }, 'objectifs:supprimer': { ok: true, id: '' } };
    };
    var cas = function(nom, id, d, exige){ return { nom: nom, id: id, reponses: rep(d), exige: exige }; };
    return [
      cas('objectifs en cours, à venir et terminés', '', donnees(LISTE), ['data-ob="obj_a1"', 'data-modif="obj_a2"', 'data-epingle="obj_a3"', 'class="rep"']),
      cas('aucun objectif — objectifs proposés', '', donnees([]), ['data-prop="mois"', 'data-prop="accessoires"']),
      cas('formulaire — nouvel objectif', 'nouveau', donnees(LISTE), ['id="o-titre"', 'id="o-cible"', 'id="o-ok"']),
      cas('formulaire — modification', 'modifier', donnees(LISTE), ['id="o-epingle"', 'id="o-debut"']),
      cas('lecture seule', '', donnees(LISTE, { peutEcrire: false }), ['class="avis"']),
      { nom: 'module des objectifs absent', id: '', reponses: { 'objectifs:donnees': { ok: false, motif: 'indisponible' }, identite: IDENTITE } },
    ];
  })(),
  /* (2026-11-22) Employés et paie : formes copiées de assets/js/employes.js (donnees, paie). */
  'employes.js': (function(){
    /* (2026-11-23, refonte piste A) Formes copiées de assets/js/employes.js : donnees() et paie(). La journée du lundi 23 :
       une personne en poste, une à venir, un trou de couverture le soir, une personne en vacances, des anomalies. */
    var RG = { periodeJours: 14, debutRef: '2026-01-04', seuilHS: 40, tauxHS: 1.5, vacancesMode: 'paie', salaireMin: 16.1, pauseAuto: true, pauseApresH: 5, pauseMin: 30,
      paques: 'vendredi', retardMin: 10, modeles: [{ id: 'm1', nom: 'Ouverture', debut: '09:00', fin: '17:00' }, { id: 'm2', nom: 'Fermeture', debut: '12:00', fin: '20:00' }] };
    var PERS = [
      { id: 'st1', nom: 'Brigitte Brousseau', role: 'Administrateur général', actif: true, taux: 0, ans: 0, mois: null, vacancesPct: 4, maladiePayees: 0,
        fiche: { id: 'st1', taux: 0, commission: 0, inclus: false, tauxHist: [{ taux: 0, des: '2000-01-01' }] } },
      { id: 'st2', nom: 'Camille Tremblay', role: 'Administrateur', actif: true, taux: 18.5, ans: 0, mois: 2, vacancesPct: 4, dateSixPct: '2029-09-02', maladiePayees: 1,
        tauxProchain: { taux: 19.25, des: '2026-12-01' },
        fiche: { id: 'st2', taux: 18.5, commission: 3, inclus: true, embauche: '2026-09-02', poste: 'Conseillère', emploi: 'plein', urgence: 'Marc Tremblay · 418 555-0199',
          tauxHist: [{ taux: 18.5, des: '2026-09-02' }, { taux: 19.25, des: '2026-12-01' }] } },
      { id: 'st3', nom: 'Léa Gagnon', role: 'Administrateur', actif: true, taux: 17.75, ans: 0, mois: 1, vacancesPct: 4, dateSixPct: '2029-10-14', maladiePayees: 0,
        fiche: { id: 'st3', taux: 17.75, commission: 2.5, inclus: true, embauche: '2026-10-14', poste: 'Conseillère', emploi: 'partiel', tauxHist: [{ taux: 17.75, des: '2026-10-14' }] } },
      { id: 'st4', nom: 'Maude Roy', role: 'Employé', actif: true, taux: 21, ans: 3, mois: 40, vacancesPct: 6, maladiePayees: 2,
        fiche: { id: 'st4', taux: 21, commission: 0, inclus: true, embauche: '2023-07-10', poste: 'Couturière', emploi: 'partiel', tauxHist: [{ taux: 21, des: '2023-07-10' }] } } ];
    var SEM = ['2026-11-22', '2026-11-23', '2026-11-24', '2026-11-25', '2026-11-26', '2026-11-27', '2026-11-28'];
    var HOR = [
      { id: 'qt1', staffId: 'st3', date: '2026-11-23', debut: '09:00', fin: '17:00', note: 'Ouverture' },
      { id: 'qt2', staffId: 'st2', date: '2026-11-23', debut: '12:00', fin: '20:00', note: 'Fermeture' },
      { id: 'qt3', staffId: 'st2', date: '2026-11-25', debut: '12:00', fin: '20:00', note: 'Fermeture' },
      { id: 'qt4', staffId: 'st3', date: '2026-11-27', debut: '09:00', fin: '17:00', note: '' },
      { id: 'qt5', staffId: 'st3', date: '2026-11-28', debut: '10:00', fin: '18:00', note: '' } ];
    var CG = [ { id: 'cg1', staffId: 'st4', date: '2026-11-23', type: 'conge', motif: 'vacances', paye: false }, { id: 'cg2', staffId: 'st4', date: '2026-11-24', type: 'conge', motif: 'vacances', paye: false } ];
    var PTSEM = [ { id: 'pt1', staffId: 'st3', entree: '2026-11-23T14:02:00.000Z', sortie: null, source: 'caisse', note: '', jour: '2026-11-23', de: '09:02', a: '', heures: 0 } ];
    var PTS = [
      { id: 'pt1', staffId: 'st3', entree: '2026-11-23T14:02:00.000Z', sortie: null, source: 'caisse', note: '', jour: '2026-11-23', heures: 0, payees: 0 },
      { id: 'pt2', staffId: 'st2', entree: '2026-11-21T15:00:00.000Z', sortie: null, source: 'caisse', note: '', jour: '2026-11-21', heures: 0, payees: 0 },
      { id: 'pt3', staffId: 'st3', entree: '2026-11-20T14:32:00.000Z', sortie: '2026-11-20T22:00:00.000Z', source: 'caisse', note: '', jour: '2026-11-20', heures: 7.47, payees: 6.97 } ];
    var COUV = { '2026-11-22': { connue: true, ferme: true, trous: [] }, '2026-11-23': { connue: true, ferme: false, debut: '09:00', fin: '21:00', trous: [{ debut: '20:00', fin: '21:00' }] } };
    SEM.slice(2).forEach(function(j){ COUV[j] = { connue: true, ferme: false, debut: '09:00', fin: '21:00', trous: [{ debut: '09:00', fin: '21:00' }] }; });
    var ANOM = [ { type: 'sortie', staffId: 'st2', nom: 'Camille Tremblay', date: '2026-11-21', pointageId: 'pt2', entree: '10:00' },
      { type: 'retard', staffId: 'st3', nom: 'Léa Gagnon', date: '2026-11-20', pointageId: 'pt3', minutes: 32, prevu: '09:00', entree: '09:32' },
      { type: 'absent', staffId: 'st2', nom: 'Camille Tremblay', date: '2026-11-19', quartId: 'qt0', prevu: '12:00–20:00' } ];
    var D = { ok: true, peutModifier: true, moi: 'st1', reglages: RG, personnel: PERS, semaine: SEM, horaires: HOR, conges: CG, pointagesSemaine: PTSEM,
      couvertures: COUV, feriesSemaine: [], publication: { publiee: true, le: '2026-11-21T20:00:00Z', par: 'Brigitte Brousseau', changes: ['st2'] }, periode: { debut: '2026-11-22', fin: '2026-12-05', jours: 14, approuvee: null }, pointages: PTS,
      enPoste: [{ staffId: 'st3', depuis: '2026-11-23T14:02:00.000Z', id: 'pt1' }], anomalies: ANOM, brutPeriode: 1453.13,
      demandes: [{ id: 'dm1', type: 'demande', staffId: 'st2', nom: 'Camille Tremblay', debut: '2026-12-21', fin: '2026-12-24', motif: 'vacances', note: 'Noël en famille', statut: 'attente', le: '2026-11-22T18:00:00Z' }],
      prochainsFeries: [{ date: '2026-12-25', nom: 'Noël' }],
      historique: [{ debut: '2026-11-08', fin: '2026-11-21', le: '2026-11-22T15:00:00Z', par: 'Brigitte Brousseau', brut: 1388.4, personnes: 3 }], aujourdhui: '2026-11-23' };
    var LIG = [
      { staffId: 'st2', nom: 'Camille Tremblay', poste: 'Conseillère', taux: 18.5, pct: 3, heures: 38, heuresSup: 2, salaireReg: 703, salaireSup: 55.5, salaire: 758.5, nbVentes: 14, ventes: 1420.4,
        commissions: 42.61, feries: [], ferie: 0, maladies: [{ date: '2026-11-26', montant: 71.2 }], maladie: 71.2, vacancesPct: 4, vacancesAcquises: 34.89, vacancesVersees: 34.89, vacancesSolde: 0, brut: 907.2, pointages: 6, ouverts: 1 },
      { staffId: 'st3', nom: 'Léa Gagnon', poste: 'Conseillère', taux: 17.75, pct: 2.5, heures: 32.5, heuresSup: 0, salaireReg: 576.88, salaireSup: 0, salaire: 576.88, nbVentes: 7, ventes: 770.1,
        commissions: 19.25, feries: [], ferie: 0, maladies: [], maladie: 0, vacancesPct: 4, vacancesAcquises: 23.85, vacancesVersees: 23.85, vacancesSolde: 0, brut: 619.98, pointages: 4, ouverts: 1 },
      { staffId: 'st4', nom: 'Maude Roy', poste: 'Couturière', taux: 21, pct: 0, heures: 12, heuresSup: 0, salaireReg: 252, salaireSup: 0, salaire: 252, nbVentes: 0, ventes: 0,
        commissions: 0, feries: [{ date: '2026-12-25', nom: 'Noël', montant: 50.4 }], ferie: 50.4, maladies: [], maladie: 0, vacancesPct: 6, vacancesAcquises: 18.14, vacancesVersees: 18.14, vacancesSolde: 0, brut: 320.54, pointages: 3, ouverts: 0 } ];
    var PAIE = { ok: true, debut: '2026-11-22', fin: '2026-12-05', reglages: RG, feries: [], approuvee: null, lignes: LIG,
      totaux: { heures: 82.5, heuresSup: 2, commissions: 61.86, ferie: 50.4, maladie: 71.2, vacances: 76.88, brut: 1847.72 } };
    var PAIE_OK = Object.assign({}, PAIE, { approuvee: { le: '2026-11-22T15:00:00Z', par: 'Brigitte Brousseau' } });
    var rep = function(d, paie){ return { identite: IDENTITE, 'employes:donnees': d, 'employes:paie': paie || PAIE,
      'employes:paieCsv': { ok: true, csv: 'Employé;Taux' }, 'employes:periode': { ok: true, debut: '2026-11-08', fin: '2026-11-21', jours: 14 },
      'employes:fiche': { ok: true, id: 'st2' }, 'employes:quart': { ok: true, id: 'qt9' }, 'employes:quartSupprimer': { ok: true },
      'employes:copierSemaine': { ok: true, copies: 3 }, 'employes:pointage': { ok: true, id: 'pt9' }, 'employes:pointageSupprimer': { ok: true },
      'employes:reglages': { ok: true }, 'employes:taux': { ok: true }, 'employes:conge': { ok: true, jours: 1 }, 'employes:congeSupprimer': { ok: true },
      'employes:approuver': { ok: true }, 'employes:rouvrir': { ok: true }, 'employes:publier': { ok: true, envois: [] }, 'employes:demandeTraiter': { ok: true },
      'employes:politiques': { ok: true, politiques: [
        { id: 'pol_1', version: 2, actif: true, maj: '2026-11-20T15:00:00Z', titreFr: 'Code de conduite', titreEn: 'Code of conduct', texteFr: 'Respect, ponctualité, confidentialité.', texteEn: 'Respect, punctuality, confidentiality.', echeance: '2026-11-30',
          suivi: [{ id: 'st2', nom: 'Camille Tremblay', signee: '2026-11-21T14:00:00Z', langue: 'fr' }, { id: 'st3', nom: 'Léa Gagnon', signee: '', langue: '' }, { id: 'st4', nom: 'Maude Roy', signee: '2026-11-22T10:00:00Z', langue: 'en' }] },
        { id: 'pol_2', version: 1, actif: true, maj: '2026-11-22T15:00:00Z', titreFr: 'Réseaux sociaux', titreEn: 'Social media', texteFr: 'Aucune photo de clients sans leur accord.', texteEn: '', echeance: '',
          suivi: [{ id: 'st2', nom: 'Camille Tremblay', signee: '', langue: '' }, { id: 'st3', nom: 'Léa Gagnon', signee: '', langue: '' }, { id: 'st4', nom: 'Maude Roy', signee: '', langue: '' }] } ] },
      'employes:politiqueEcrire': { ok: true, id: 'pol_3', version: 1 }, 'employes:politiqueRetirer': { ok: true } }; };
    var FINIE = Object.assign({}, D, { aujourdhui: '2026-12-08' });
    return [
      { nom: 'aujourd’hui', id: 'aujourdhui', reponses: rep(D), exige: ['data-pmod="pt2"', 'data-absent="2"', 'data-dok="dm1"'] },
      { nom: 'horaire du jour', id: 'horaire', reponses: rep(D), exige: ['data-zone="st2"', 'data-qmod="qt2"', 'data-cgx="cg1"', 'data-mod="m1"', 'id="em-copier"', 'id="em-publier"'] },
      { nom: 'équipe et fiche', id: 'equipe', reponses: rep(D), exige: ['data-fiche="st2"', 'data-act="taux"'] },
      { nom: 'paie en cours', id: 'paie', reponses: rep(D), exige: ['id="em-csv"', 'id="bulletin"', 'data-ligne="st4"'] },
      { nom: 'paie prête à approuver', id: 'paie', reponses: rep(Object.assign({}, FINIE, { anomalies: [] })), exige: ['id="em-approuver"'] },
      { nom: 'paie approuvée', id: 'paie', reponses: rep(D, PAIE_OK), exige: ['id="em-rouvrir"', 'data-allerper="2026-11-08"'] },
      { nom: 'politiques à signer', id: 'politiques', reponses: rep(D), exige: ['data-polmod="pol_1"', 'id="pol-neuve"'] },
      { nom: 'réglages de la paie', id: 'reglages', reponses: rep(D), exige: ['id="r-mi"', 'id="r-mods"'] },
      { nom: 'aucun personnel', id: 'equipe', reponses: rep(Object.assign({}, D, { personnel: [], horaires: [], pointages: [], enPoste: [], anomalies: [] })) },
      { nom: 'droit absent', id: '', reponses: { identite: IDENTITE, 'employes:donnees': { ok: false, motif: 'droit' } } },
    ];
  })(),
  /* (2026-11-20) Relance des clients endormis : formes copiées de assets/js/relance.js (candidats, bilan, réglages). */
  'relance.js': (function(){
    var REG = { seuil: 90, plafond: 540, delai: 60, sujet: '{prenom}, de nouvelles pièces vous attendent',
      mot: 'Cela fait un petit moment ! Nous avons choisi pour vous quelques nouveautés, dans votre taille.', code: '' };
    var SUG = [ { id: 'p1', nom: 'Robe Élégance mi-longue', prix: 89.99, image: '' }, { id: 'p2', nom: 'Manteau d’hiver Aurore', prix: 249, image: '' },
      { id: 'p3', nom: 'Foulard de laine', prix: 39.99, image: '' } ];
    var C = [
      { id: 'u1', nom: 'Josée Lafleur', prenom: 'Josée', courriel: 'josee@exemple.ca', joursDepuis: 104, derniere: '2026-08-08', commandes: 12, total: 1450.25, segment: 'vip',
        taille: 'M', categorie: 'robes', etat: 'pret', dateRelance: '', suggestions: SUG },
      { id: 'u2', nom: 'Luc Bernard', prenom: 'Luc', courriel: 'luc@exemple.ca', joursDepuis: 96, derniere: '2026-08-16', commandes: 2, total: 210, segment: 'regulier',
        taille: 'L', categorie: 'manteaux', etat: 'pret', dateRelance: '', suggestions: SUG.slice(1) },
      { id: 'u3', nom: 'Paul Gagné', prenom: 'Paul', courriel: 'paul@exemple.ca', joursDepuis: 131, derniere: '2026-07-12', commandes: 3, total: 289.5, segment: 'inactif',
        taille: 'S', categorie: 'hauts', etat: 'sans_consentement', dateRelance: '', suggestions: [] },
      { id: 'u4', nom: 'Anne Roy', prenom: 'Anne', courriel: 'anne@exemple.ca', joursDepuis: 210, derniere: '2026-04-24', commandes: 1, total: 89.95, segment: 'inactif',
        taille: 'M', categorie: 'robes', etat: 'deja_relance', dateRelance: '2026-10-30', suggestions: SUG.slice(0, 2) } ];
    var BILAN = { envoyes90: 18, revenus: 4, taux: 22.2, montant: 1240.5, historique: [
      { id: 'r1', clientId: 'u4', nom: 'Anne Roy', date: '2026-10-30', revenu: false, montant: 0 },
      { id: 'r2', clientId: 'u9', nom: 'Marc Dubé', date: '2026-10-12', revenu: true, montant: 312 } ] };
    var donnees = function(c, b, extra){ return Object.assign({ ok: true, aujourdhui: '2026-11-20', candidats: c, bilan: b, reglages: REG, envoiPossible: true, peutEnvoyer: true }, extra || {}); };
    var APER = { ok: true, sujet: 'Josée, de nouvelles pièces vous attendent', courriel: 'josee@exemple.ca',
      html: '<!DOCTYPE html><html><body style="font-family:sans-serif;padding:20px"><p>Bonjour Josée,</p><p>Cela fait un petit moment !</p></body></html>' };
    var rep = function(d){
      return { 'relance:donnees': d, identite: IDENTITE, 'relance:apercu': APER,
        'relance:envoyer': { ok: true, envoyes: 2, echecs: [], nuage: true }, 'relance:reglages': { ok: true } };
    };
    var cas = function(nom, id, d, exige){ return { nom: nom, id: id, reponses: rep(d), exige: exige }; };
    var VIDE_B = { envoyes90: 0, revenus: 0, taux: 0, montant: 0, historique: [] };
    return [
      cas('clients endormis : prêts, sans consentement, déjà relancé', '', donnees(C, BILAN), ['data-coche="u1"', 'data-apercu="u2"', 'id="r-tout"', 'data-pages="relance"']),
      cas('personne ne dort', '', donnees([], VIDE_B), ['class="vide-r"']),
      cas('réglages seuls (Configuration › Modules)', 'config-seul', donnees(C, BILAN), ['id="g-seuil"', 'id="g-sujet"', 'id="g-ok"']),
      cas('aperçu du courriel', 'apercu', donnees(C, BILAN), ['id="r-cadre"', 'id="a-envoyer"']),
      cas('historique', 'historique', donnees(C, BILAN), ['data-pages="relance-hist"']),
      cas('envoi non configuré, lecture seule', '', donnees(C, BILAN, { envoiPossible: false, peutEnvoyer: false }), ['class="avis"']),
      { nom: 'module de relance absent', id: '', reponses: { 'relance:donnees': { ok: false, motif: 'indisponible' }, identite: IDENTITE } },
    ];
  })(),
  /* (2026-11-22) La santé des données : un rapport avec des écarts (tous les genres d exemple), puis tout concorde. */
  'fiabilite.js': [
    { nom: 'écarts trouvés', id: '', reponses: { identite: IDENTITE, 'fiabilite:rapport': { ok: true, libelles: {}, rapports: [
      { au: '2026-11-22T08:00:00Z', total: 7, origine: 'nuit', rapport: { ok: true, au: '2026-11-22T08:00:00Z', total: 7,
        lus: { commandes: 412, factures: 409, produits: 80, remboursements: 23 },
        controles: {
          stock_non_decompte: { nb: 2, exemples: [{ numero: 'C-0002-14520', id: 'ord_0412_a1b2c3', date: '2026-11-21', total: 149.41 }, { numero: 'C-0002-14498', id: 'ord_0409_d4e5f6', date: '2026-11-20', total: 89 }] },
          sans_facture: { nb: 1, exemples: [{ numero: 'C-0002-14477', id: 'ord_0405_x1', date: '2026-11-19', total: 61.2 }] },
          facture_orpheline: { nb: 0, exemples: [] },
          totaux_differents: { nb: 1, exemples: [{ numero: 'C-0002-14410', id: 'ord_0399_y2', date: '2026-11-15', total: 120.5, facture: 'F-0002-30871', totalFacture: 118.5 }] },
          livree_impayee: { nb: 0, exemples: [] },
          numero_double: { nb: 1, exemples: [{ numero: 'F-0002-30412', sorte: 'facture', nb: 2 }] },
          rembourse_trop: { nb: 0, exemples: [] },
          stock_negatif: { nb: 2, exemples: [{ produit: 'Robe Mila', id: 'prod_0014', variante: 'M-Noir', quantite: -1 }, { produit: 'Chemise Walla', id: 'prod_0031', variante: 'S-Blanc', quantite: -2 }] },
          hors_ligne_coincee: { nb: 0, exemples: [] } } } },
      { au: '2026-11-21T08:00:00Z', total: 3, origine: 'nuit', rapport: null },
      { au: '2026-11-20T08:00:00Z', total: 0, origine: 'nuit', rapport: null },
      { au: '2026-11-19T08:00:00Z', total: 1, origine: 'nuit', rapport: null } ] },
      'commandes:ouvrirDetail': { ok: true }, 'produits:ouvrir': { ok: true } } },
    { nom: 'tout concorde', id: '', reponses: { identite: IDENTITE, 'fiabilite:rapport': { ok: true, libelles: {}, rapports: [
      { au: '2026-11-22T08:00:00Z', total: 0, origine: 'nuit', rapport: { ok: true, au: '2026-11-22T08:00:00Z', total: 0,
        lus: { commandes: 412, factures: 412, produits: 80, remboursements: 23 }, controles: { stock_non_decompte: { nb: 0, exemples: [] } } } } ] } } },
  ],
  /* (2026-11-22) L'assistante : l'accueil (idées de questions), puis une conversation (réponse, lien, coût), puis un refus. */
  'assistante.js': [
    { nom: 'accueil — idées de questions', id: '', reponses: { identite: IDENTITE, 'assistante:demander': { ok: true, reponse: 'Cette semaine : 14 commandes pour 1 696,35 $, soit 18 % de plus que la semaine dernière (1 437,60 $).', liens: [{ cle: 'tableau', libelle: 'Tableau de bord' }], cout: 0.02 }, 'assistante:ouvrir': { ok: true } }, exige: ['data-idee='] },
    { nom: 'conversation — une réponse et son lien', id: '', reponses: { identite: IDENTITE, 'assistante:demander': { ok: true, reponse: 'La Robe Mila se vend le mieux en M ce mois-ci : 9 pièces, 809,55 $. Il en reste 2 en M.', liens: [{ cle: 'inventaire', libelle: 'Inventaire' }], cout: 0.02 }, 'assistante:ouvrir': { ok: true } },
      js: "setTimeout(function(){var b=document.querySelector('[data-idee]');if(b)b.click();},50)" },
    { nom: 'clé absente', id: '', reponses: { identite: IDENTITE, 'assistante:demander': { ok: false, motif: 'cle_absente' } },
      js: "setTimeout(function(){var b=document.querySelector('[data-idee]');if(b)b.click();},50)" },
  ],
  /* (2026-11-22) Démarque intelligente : une sortie RÉELLE du moteur (assets/js/demarque.js) sur un catalogue fictif. */
  'demarque.js': (function(){
    var D = {"ok":true,"lignes":[{"productId":"p1","nom":"Manteau Aurore","categorie":"manteaux","image":"","raison":"dort-180","stock":5,"sansVente":200,"vendus90":0,"ecoulement":0,"prix":240,"cout":90,"sansCout":false,"dejaPromo":false,"rabais":40,"rabaisVoulu":40,"nouveauPrix":144,"margeAvant":150,"margeApres":54,"valeurStock":450,"revenuSiTout":720},{"productId":"p2","nom":"Robe Mila","categorie":"robes","image":"","raison":"dort-90","stock":4,"sansVente":100,"vendus90":0,"ecoulement":0,"prix":89.95,"cout":30,"sansCout":false,"dejaPromo":false,"rabais":25,"rabaisVoulu":25,"nouveauPrix":67.46,"margeAvant":59.95,"margeApres":37.46,"valeurStock":120,"revenuSiTout":269.84},{"productId":"p4","nom":"Chemise Walla","categorie":"hauts","image":"","raison":"orphelines","stock":2,"sansVente":10,"vendus90":1,"ecoulement":33,"prix":69,"cout":20,"sansCout":false,"dejaPromo":false,"rabais":20,"rabaisVoulu":20,"nouveauPrix":55.2,"margeAvant":49,"margeApres":35.2,"valeurStock":40,"revenuSiTout":110.4},{"productId":"p3","nom":"Jupe Camélia","categorie":"jupes","image":"","raison":"dort-60","stock":6,"sansVente":70,"vendus90":1,"ecoulement":14,"prix":59,"cout":48,"sansCout":false,"dejaPromo":false,"rabais":10,"rabaisVoulu":15,"nouveauPrix":53.1,"margeAvant":11,"margeApres":5.1,"valeurStock":288,"revenuSiTout":318.6},{"productId":"p5","nom":"Pantalon Yaolin","categorie":"pantalons","image":"","raison":"lent","stock":12,"sansVente":10,"vendus90":1,"ecoulement":8,"prix":79,"cout":0,"sansCout":true,"dejaPromo":false,"rabais":15,"rabaisVoulu":15,"nouveauPrix":67.15,"margeAvant":null,"margeApres":null,"valeurStock":0,"revenuSiTout":805.8},{"productId":"p7","nom":"Top Lina","categorie":"hauts","image":"","raison":"dort-180","stock":4,"sansVente":300,"vendus90":0,"ecoulement":0,"prix":39,"cout":10,"sansCout":false,"dejaPromo":true,"rabais":40,"rabaisVoulu":40,"nouveauPrix":23.4,"margeAvant":29,"margeApres":13.4,"valeurStock":40,"revenuSiTout":93.6}],"minces":[],"peutAppliquer":true,"resume":{"pieces":5,"unites":29,"immobilise":898,"revenu":2224.64,"dejaPromo":1,"minces":0}};
    var rep = function(d){ return { 'demarque:donnees': d, identite: IDENTITE, 'demarque:appliquer': { ok: true, faites: [{ rabais: 25, produits: 1 }], refus: [], fin: '2026-12-13' } }; };
    var vide = JSON.parse(JSON.stringify(D)); vide.lignes = []; vide.resume = { pieces: 0, unites: 0, immobilise: 0, revenu: 0, dejaPromo: 0, minces: 0 };
    var lecture = JSON.parse(JSON.stringify(D)); lecture.peutAppliquer = false;
    return [
      { nom: 'pièces qui dorment, rabais proposés', id: '', reponses: rep(D), exige: ['data-pages="demarque"', 'data-dmr=', 'id="dm-ok"'] },
      { nom: 'rien à démarquer', id: '', reponses: rep(vide) },
      { nom: 'lecture seule', id: '', reponses: rep(lecture) },
      { nom: 'module de démarque absent', id: '', reponses: { 'demarque:donnees': { ok: false, motif: 'indisponible' }, identite: IDENTITE } },
    ];
  })(),
  /* (2026-11-22) Prévision des ventes : une sortie RÉELLE du moteur (assets/js/prevision.js) sur deux ans de ventes simulées. */
  'prevision.js': (function(){
    var D = {"ok":true,"aujourdhui":"2026-11-22","semaines":12,"delai":21,"saison":1.42,"avecSaison":true,"histoSemaines":65,"passe":[{"debut":"2026-08-02","unites":10},{"debut":"2026-08-09","unites":12},{"debut":"2026-08-16","unites":10},{"debut":"2026-08-23","unites":11},{"debut":"2026-08-30","unites":11},{"debut":"2026-09-06","unites":10},{"debut":"2026-09-13","unites":11},{"debut":"2026-09-20","unites":11},{"debut":"2026-09-27","unites":11},{"debut":"2026-10-04","unites":10},{"debut":"2026-10-11","unites":11},{"debut":"2026-10-18","unites":11},{"debut":"2026-10-25","unites":10},{"debut":"2026-11-01","unites":26},{"debut":"2026-11-08","unites":24},{"debut":"2026-11-15","unites":24}],"futur":[{"debut":"2026-11-22","unites":23.4,"bas":17.3,"haut":29.5},{"debut":"2026-11-29","unites":24.4,"bas":18.3,"haut":30.4},{"debut":"2026-12-06","unites":24.4,"bas":18.3,"haut":30.4},{"debut":"2026-12-13","unites":23.4,"bas":17.3,"haut":29.5},{"debut":"2026-12-20","unites":25.3,"bas":19.2,"haut":31.4},{"debut":"2026-12-27","unites":23.4,"bas":17.3,"haut":29.5},{"debut":"2027-01-03","unites":23.4,"bas":17.3,"haut":29.5},{"debut":"2027-01-10","unites":25.3,"bas":19.2,"haut":31.4},{"debut":"2027-01-17","unites":23.4,"bas":17.3,"haut":29.5},{"debut":"2027-01-24","unites":24.4,"bas":18.3,"haut":30.4},{"debut":"2027-01-31","unites":24.4,"bas":18.3,"haut":30.4},{"debut":"2027-02-07","unites":23.4,"bas":17.3,"haut":29.5}],"lignes":[{"productId":"pM","nom":"Manteau Aurore laine bouillie","image":"","vendus12":126,"rythme":13.3,"prevu":227,"bas":197,"haut":257,"stock":14,"enCommande":0,"rupture":"2026-11-27","commanderAvant":"2026-11-22","aCommander":270,"cout":40,"urgence":"maintenant","jeune":false},{"productId":"pJ","nom":"Jupe Camélia","image":"","vendus12":16,"rythme":1.3,"prevu":22,"bas":20,"haut":25,"stock":6,"enCommande":4,"rupture":"2026-12-14","commanderAvant":"2026-11-23","aCommander":22,"cout":18,"urgence":"bientot","jeune":false},{"productId":"pR","nom":"Robe Mila","image":"","vendus12":28,"rythme":2.3,"prevu":39,"bas":37,"haut":42,"stock":50,"enCommande":0,"rupture":"2027-03-09","commanderAvant":"2027-02-16","aCommander":0,"cout":20,"urgence":"ok","jeune":false},{"productId":"pX","nom":"Chemise Walla","image":"","vendus12":0,"rythme":0,"prevu":0,"bas":0,"haut":0,"stock":3,"enCommande":0,"rupture":"","commanderAvant":"","aCommander":0,"cout":0,"urgence":"ok","jeune":true}],"resume":{"unitesPrevues":288,"aCommander":2,"unitesACommander":292,"coutACommander":11196,"maintenant":1},"peutVoirCout":true};
    var rep = function(d){ return { 'prevision:donnees': d, identite: IDENTITE, 'prevision:reappro': { ok: true } }; };
    var sans = JSON.parse(JSON.stringify(D)); sans.avecSaison = false; sans.saison = 1;
    var vide = JSON.parse(JSON.stringify(D)); vide.lignes = []; vide.resume = { unitesPrevues: 0, aCommander: 0, unitesACommander: 0, coutACommander: 0, maintenant: 0 };
    return [
      { nom: 'prévision : courbe, pièces urgentes', id: '', reponses: rep(D), exige: ['class="passe"', 'class="futur"', 'data-pages="prevision"', 'id="pv-reappro"', 'class="alerte"'] },
      { nom: 'sans un an d’historique', id: '', reponses: rep(sans), exige: ['class="avis"'] },
      { nom: 'rien à prévoir', id: '', reponses: rep(vide) },
      { nom: 'module de prévision absent', id: '', reponses: { 'prevision:donnees': { ok: false, motif: 'indisponible' }, identite: IDENTITE } },
    ];
  })(),
  /* (2026-11-22) Trésorerie des 90 jours : formes copiées de assets/js/tresorerie.js (projeter). */
  'tresorerie.js': (function(){
    var jours = [], s = 8400;
    for (var i = 0; i < 90; i++) {
      var d = new Date(2026, 10, 22 + i), cle = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
      var sort = 180 + (d.getDate() === 1 ? 2400 : 0) + (cle === '2027-01-31' ? 3100 : 0);
      s = Math.round((s + 420 - sort) * 100) / 100;
      jours.push({ date: cle, entrees: 420, sorties: sort, solde: s });
    }
    var creux = jours.reduce(function(m, j){ return (!m || j.solde < m.solde) ? j : m; }, null);
    var REG = { solde: 8400, soldeLe: '2026-11-22', plancher: 2000,
      fixes: [ { nom: 'Loyer', montant: 2400, jour: 1 } ], ponctuels: [ { nom: 'Salon de la mode', montant: 650, date: '2026-12-10', sens: 'sortie' } ] };
    var EVTS = [
      { date: '2026-12-01', montant: 2400, libelle: 'Loyer', source: 'fixe' },
      { date: '2026-12-10', montant: 650, libelle: 'Salon de la mode', source: 'ponctuel' },
      { date: '2026-12-22', montant: 1840.5, libelle: 'Bon de commande BC-0012 — Tissus Laval', source: 'bon' },
      { date: '2027-01-01', montant: 2400, libelle: 'Loyer', source: 'fixe' },
      { date: '2027-01-31', montant: 3100, libelle: 'Remise TPS/TVQ (trimestre 4, estimée)', source: 'taxes' },
      { date: '2027-02-01', montant: 2400, libelle: 'Loyer', source: 'fixe' } ];
    var proj = function(extra){ return Object.assign({ aujourdhui: '2026-11-22', reglages: REG, ventesParJour: [300, 380, 400, 420, 450, 520, 470], depensesParJour: 180,
      evenements: EVTS, jours: jours, creux: { date: creux.date, solde: creux.solde }, sousPlancher: 0, premierSous: null,
      totalEntrees: 37800, totalSorties: 30000, soldeFinal: jours[89].solde }, extra || {}); };
    var rep = function(p, peut){ return { 'tresorerie:donnees': { ok: true, projection: p, peutModifier: peut !== false }, identite: IDENTITE, 'tresorerie:reglages': { ok: true } }; };
    return [
      { nom: 'projection : courbe, creux, échéances', id: '', reponses: rep(proj()), exige: ['class="solde"', 'class="creux"', 'data-pages="tresorerie"'] },
      { nom: 'sous le seuil d’alerte', id: '', reponses: rep(proj({ premierSous: '2027-01-31', sousPlancher: 12 })), exige: ['class="alerte"'] },
      { nom: 'réglages seuls (Configuration › Modules)', id: 'config-seul', reponses: rep(proj()), exige: ['id="g-solde"', 'data-fn="0"', 'data-pn="1"', 'id="g-ok"'] },
      { nom: 'solde jamais saisi, lecture seule', id: '', reponses: rep(proj({ reglages: Object.assign({}, REG, { soldeLe: '' }), evenements: [] }), false), exige: ['class="avis"'] },
      { nom: 'module de trésorerie absent', id: '', reponses: { 'tresorerie:donnees': { ok: false, motif: 'indisponible' }, identite: IDENTITE } },
    ];
  })(),
  /* (2026-11-21) Fermeture de caisse : formes copiées de assets/js/fermeture.js (journee, historique). */
  'fermeture.js': (function(){
    var MODES = [ { cle: 'comptant', nom: 'Comptant' }, { cle: 'terminal', nom: 'Terminal Square' }, { cle: 'interac', nom: 'Interac' }, { cle: 'autre', nom: 'Autre' } ];
    var COUP = [100, 50, 20, 10, 5, 2, 1, 0.25, 0.10, 0.05];
    var J = { jour: '2026-11-21', nbVentes: 14, articles: 23, total: 1696.35, tps: 73.77, tvq: 147.17, rabais: 42.5,
      parMode: { comptant: { nb: 4, total: 412.5 }, terminal: { nb: 9, total: 1184.1 }, interac: { nb: 1, total: 99.75 }, autre: { nb: 0, total: 0 } },
      liens: 1, liensTotal: 129.99, nbRemb: 1, rembComptant: 20, rembAutres: 0, panier: 121.17 };
    var HIST = [
      { id: 'fer_2026-11-20', jour: '2026-11-20', par: 'Claire Fortin', total: 1420.4, attendu: 612.5, compte: 607.5, ecart: -5, ecartTerminal: 0 },
      { id: 'fer_2026-11-19', jour: '2026-11-19', par: 'Bob Brousseau', total: 988.1, attendu: 455, compte: 455, ecart: 0, ecartTerminal: null },
      { id: 'fer_2026-11-18', jour: '2026-11-18', par: 'Claire Fortin', total: 1210, attendu: 530.25, compte: 532.25, ecart: 2, ecartTerminal: 0 } ];
    var DEJA = { id: 'fer_2026-11-21', jour: '2026-11-21', par: 'Bob Brousseau', fermeLe: '2026-11-21T18:04:00.000Z', fond: 200, coupures: { '100': 2, '50': 4, '20': 9, '0.25': 2 },
      sorties: [ { motif: 'Café', montant: 4.5 } ], totSorties: 4.5, attendu: 588, compte: 580.5, ecart: -7.5, terminalRapport: 1184.1, ecartTerminal: 0, fondSuivant: 200, note: 'Écart : un remboursement comptant mal saisi.', journee: J };
    var donnees = function(deja, extra){ return Object.assign({ ok: true, aujourdhui: '2026-11-21', jour: '2026-11-21', journee: J, fondPropose: 200, deja: deja,
      historique: HIST, modes: MODES, coupures: COUP, peutFermer: true }, extra || {}); };
    var rep = function(d){ return { 'fermeture:donnees': d, identite: IDENTITE, 'fermeture:fermer': { ok: true, id: 'fer_2026-11-21', ecart: 0 }, 'fermeture:imprimer': { ok: true } }; };
    var cas = function(nom, id, d, exige){ return { nom: nom, id: id, reponses: rep(d), exige: exige }; };
    return [
      cas('journée à fermer : ventes par mode, tiroir à compter', '', donnees(null), ['data-coup="100"', 'id="t-fond"', 'id="t-term"', 'id="t-fermer"']),
      cas('journée déjà fermée (rapport Z)', 'fermee', donnees(DEJA), ['id="t-refaire"', 'data-imprimer="fer_2026-11-21"']),
      cas('journées fermées', 'historique', donnees(null), ['data-pages="fermetures"', 'data-imprimer="fer_2026-11-20"']),
      cas('lecture seule', '', donnees(null, { peutFermer: false }), ['class="avis"']),
      { nom: 'module de fermeture absent', id: '', reponses: { 'fermeture:donnees': { ok: false, motif: 'indisponible' }, identite: IDENTITE } },
    ];
  })(),
  'rappels.js': (function(){
    var FREQ = [
      { cle: 'unique', nom: 'Une seule fois' }, { cle: 'quotidien', nom: 'Chaque jour' },
      { cle: 'hebdomadaire', nom: 'Chaque semaine' }, { cle: 'mensuel', nom: 'Chaque mois' },
      { cle: 'trimestriel', nom: 'Chaque trimestre' }, { cle: 'annuel', nom: 'Chaque année' },
    ];
    var MODS = [
      { cle: '', nom: '— aucun —' }, { cle: 'depenses', nom: 'Dépenses' },
      { cle: 'vehicules', nom: 'Véhicules et déplacements' }, { cle: 'impot', nom: 'Fiscalité et impôt' },
      { cle: 'bankrec', nom: 'Conciliation bancaire' }, { cle: 'livre', nom: 'Livre de comptes' },
      { cle: 'compta', nom: 'Rapports et budget' }, { cle: 'factures', nom: 'Factures' },
      { cle: 'inventaire', nom: 'Inventaire' }, { cle: 'commandes', nom: 'Commandes' },
    ];
    var modele = function(cle, titre, module, frequence, prochaine, note, deja){
      return { cle: cle, titre: titre, note: note, module: module, frequence: frequence, prochaine: prochaine, deja: !!deja };
    };
    var MODELES = function(pris){
      pris = pris || {};
      return [
        modele('depenses-semaine', 'Saisir les dépenses de la semaine', 'depenses', 'hebdomadaire', '2026-10-02',
          'Factures, reçus, relevés : une dépense saisie tout de suite garde sa pièce et ses taxes.', pris['depenses-semaine']),
        modele('deplacements-semaine', 'Inscrire les déplacements de la semaine', 'vehicules', 'hebdomadaire', '2026-10-02',
          'Le registre fait la part d’affaires du véhicule : un déplacement oublié est une déduction perdue.', pris['deplacements-semaine']),
        modele('conciliation-mois', 'Conciliation bancaire du mois', 'bankrec', 'mensuel', '2026-10-05',
          'Rapprocher le relevé du mois précédent.', pris['conciliation-mois']),
        modele('tps-tvq-trimestre', 'Remise TPS/TVQ du trimestre', 'impot', 'trimestriel', '2026-10-31',
          'Déclaration et paiement un mois après la fin du trimestre (30 avril, 31 juillet, 31 octobre, 31 janvier). Lignes 106 et 206 : les CTI/RTI des dépenses.', pris['tps-tvq-trimestre']),
        modele('acomptes', 'Acompte provisionnel (impôt fédéral et du Québec)', 'impot', 'trimestriel', '2026-12-15',
          '15 mars, 15 juin, 15 septembre, 15 décembre.', pris['acomptes']),
        modele('odometre', 'Relever l’odomètre de chaque véhicule', 'vehicules', 'annuel', '2026-12-31',
          'Le compteur au 31 décembre ferme l’année et ouvre la suivante : sans lui, la part d’affaires n’est pas établie.', pris['odometre']),
        modele('impot-paiement', 'Payer le solde d’impôt de l’année', 'impot', 'annuel', '2027-04-30',
          'Le solde est dû le 30 avril, même si la déclaration d’un travailleur autonome peut attendre au 15 juin.', pris['impot-paiement']),
        modele('impot-declaration', 'Déposer la déclaration de revenus (T1 et TP-1)', 'impot', 'annuel', '2027-06-15',
          'Travailleur autonome : au plus tard le 15 juin. Imprimez la T2125 et le TP-80 depuis Fiscalité et impôt.', pris['impot-declaration']),
      ];
    };
    var rap = function(id, titre, etat, prochaine, frequence, module, o){
      return Object.assign({ id: id, titre: titre, note: '', frequence: frequence, prochaine: prochaine, jour: null,
        module: module, courriel: false, actif: etat !== 'termine', modele: '', dernierFait: '', etat: etat, historique: [] }, o || {});
    };
    var LISTE = [
      rap('r1', 'Saisir les dépenses de la semaine', 'retard', '2026-09-25', 'hebdomadaire', 'depenses',
        { modele: 'depenses-semaine', note: 'Factures, reçus, relevés : une dépense saisie tout de suite garde sa pièce et ses taxes.',
          dernierFait: '2026-09-19', courriel: true,
          historique: [{ le: '2026-09-19T16:42:00.000Z', geste: 'fait', echeance: '2026-09-18', par: 'Brigitte Brousseau' },
            { le: '2026-09-11T13:05:00.000Z', geste: 'reporte', echeance: '2026-09-11', vers: '2026-09-12', par: 'Brigitte Brousseau' }] }),
      rap('r2', 'Conciliation bancaire du mois', 'retard', '2026-09-05', 'mensuel', 'bankrec', { modele: 'conciliation-mois', jour: 5 }),
      rap('r3', 'Inscrire les déplacements de la semaine', 'aujourdhui', '2026-10-02', 'hebdomadaire', 'vehicules', { modele: 'deplacements-semaine' }),
      rap('r4', 'Renouveler l’assurance de la boutique', 'bientot', '2026-10-06', 'unique', '', { courriel: true, note: 'Appeler le courtier avant le 10.' }),
      rap('r5', 'Commander les sacs et le papier de soie', 'bientot', '2026-10-08', 'mensuel', 'inventaire', { jour: 8 }),
      rap('r6', 'Remise TPS/TVQ du trimestre', 'avenir', '2026-10-31', 'trimestriel', 'impot', { modele: 'tps-tvq-trimestre', jour: 31 }),
      rap('r7', 'Relever l’odomètre de chaque véhicule', 'avenir', '2026-12-31', 'annuel', 'vehicules', { modele: 'odometre', jour: 31 }),
      rap('r8', 'Commander les étiquettes de Noël', 'termine', '2026-09-15', 'unique', 'commandes', { dernierFait: '2026-09-15' }),
      rap('r9', 'Vérifier les factures impayées', 'termine', '', 'unique', 'factures', { dernierFait: '2026-08-30' }),
    ];
    var pris = { 'depenses-semaine': 1, 'conciliation-mois': 1, 'deplacements-semaine': 1, 'tps-tvq-trimestre': 1, 'odometre': 1 };
    var donnees = function(liste, modeles, droits){
      return Object.assign({ ok: true, aujourdhui: '2026-10-02', rappels: liste,
        nbDus: liste.filter(function(r){ return r.etat === 'retard' || r.etat === 'aujourdhui'; }).length,
        modeles: modeles, frequences: FREQ, modules: MODS,
        peutAjouter: true, peutModifier: true, peutSupprimer: true }, droits || {});
    };
    var GARNI = donnees(LISTE, MODELES(pris));
    var VIDE = donnees([], MODELES({}));
    var LECTURE = donnees(LISTE, MODELES(pris), { peutAjouter: false, peutModifier: false, peutSupprimer: false });
    var rep = function(d){
      return { 'rappels:donnees': d, identite: IDENTITE,
        'rappels:etat': { ok: true, aujourdhui: '2026-10-02', dus: (d.rappels || []).filter(function(r){ return r.etat === 'retard' || r.etat === 'aujourdhui'; }) },
        'rappels:ecrire': { ok: true, id: 'rap_mh9a1' }, 'rappels:modele': { ok: true, id: 'rap_mh9a2' },
        'rappels:fait': { ok: true, id: 'r1' }, 'rappels:reporter': { ok: true, id: 'r1' }, 'rappels:supprimer': { ok: true, id: '' } };
    };
    var cas = function(nom, id, d, exige){ return { nom: nom, id: id, reponses: rep(d), exige: exige }; };
    return [
      cas('liste garnie (retard, aujourd’hui, semaine, à venir, terminés)', '', GARNI,
        ['data-fait="r1"', 'data-menu="r3"', 'data-ouvrir="depenses"', 'data-modele="acomptes"']),
      cas('terminés repliés sous une liste courte', '', donnees([LISTE[2], LISTE[7], LISTE[8]], MODELES(pris)), ['data-repli="termine"']),
      cas('modèle déjà ajouté (pastille, pas de bouton)', '', GARNI, ['déjà ajouté']),
      cas('aucun rappel — appel aux rappels proposés', '', VIDE, ['data-act="tout"', 'data-modele="depenses-semaine"']),
      cas('formulaire — nouveau rappel (mensuel : jour du mois)', 'nouveau', GARNI, ['id="r-ok"', 'id="r-jour"', 'id="r-courriel"']),
      cas('formulaire — modification (historique, actif)', 'modifier', GARNI, ['id="r-actif"', 'class="hist"']),
      cas('menu « Reporter » ouvert', 'reporter', GARNI, ['id="r-repdate"', 'data-repj="7"']),
      cas('lecture seule', '', LECTURE, ['class="avis"']),
      { nom: 'module des rappels absent', id: '', reponses: { 'rappels:donnees': { ok: false, motif: 'indisponible' }, identite: IDENTITE } },
    ];
  })(),

  // ── DÉCOMPTE D'INACTIVITÉ ──────────────────────────────────────────────────
  // ⚠ Cette fenêtre n'INTERROGE rien : elle reçoit sa durée par son paramètre
  // d'ouverture et n'appelle le pont qu'au CLIC. Le jeu d'essai ne prouve donc
  // que le dessin — c'est-à-dire exactement ce que ce garde-fou sait prouver,
  // et il vaut mieux le dire que de laisser croire à davantage.
  'inactivite.js': [
    { nom: 'soixante secondes', id: '60', reponses: { identite: IDENTITE } },
  ],

  // ── REMBOURSEMENTS ET CRÉDITS ──────────────────────────────────────────────
  // ⚠ FORME RÉELLE de remboursements:liste (cœur Admin._remboursementsDonnees).
  // DEUX cas d'ouverture, et il en faut deux : la table des crédits n'est pas
  // celle des remboursements, et elle porte le PASSIF — la moitié qui compte
  // pour le comptable. Sans l'état d'ouverture, aucun jeu ne la dessinerait.
  'remboursements.js': [
    {
      nom: 'remboursements',
      id: '',
      reponses: {
        'remboursements:liste': {
          ok: true, onglet: 'remboursements', page: 0, pages: 1, taille: 25,
          comptes: { remboursements: 3, credits: 2 },
          tuiles: { rembourse: '412,55 $', nbRemb: 3, emis: '180,00 $', nbCredits: 2,
            utilise: '45,00 $', solde: '135,00 $', nbActifs: 1 },
          lignes: [
            { id: 'rf1', numero: 'RMB-0002-101', date: '7 août 2026', commandeId: 'o_1',
              commande: 'CMD-0002-22010', client: 'Bobby Brousseau', type: 'original',
              typeLbl: 'Moyen original', motif: 'Article non conforme',
              sousTotal: '250,00 $', tps: '12,50 $', tvq: '24,94 $', total: '287,44 $', totalN: 287.44 },
            { id: 'rf2', numero: 'RMB-0002-102', date: '5 août 2026', commandeId: 'o_2',
              commande: 'CMD-0002-22008', client: 'Marie Tremblay', type: 'credit',
              typeLbl: 'Crédit boutique', motif: 'Retour hors délai — crédit accordé',
              sousTotal: '100,00 $', tps: '5,00 $', tvq: '9,98 $', total: '114,98 $', totalN: 114.98 },
            // ⚠ Le remboursement de FRAIS : il n'a pas d'articles et se distingue.
            { id: 'rf3', numero: 'RMB-0002-103', date: '2 août 2026', commandeId: '',
              commande: 'CMD-0002-21990', client: 'Julie Gagnon', type: 'fees_refund',
              typeLbl: 'Frais de service', motif: 'Frais retenus remboursés',
              sousTotal: '10,13 $', tps: '0,00 $', tvq: '0,00 $', total: '10,13 $', totalN: 10.13 },
          ],
        },
        'remboursements:ouvrir': { ok: true },
        identite: IDENTITE,
      },
    },
    {
      // ⚠ LES CRÉDITS : le passif, avec le détail des utilisations et les trois
      // statuts. Un crédit SANS date d'expiration n'est PAS expiré.
      nom: 'credits boutique',
      id: 'credits',
      reponses: {
        'remboursements:liste': {
          ok: true, onglet: 'credits', page: 0, pages: 1, taille: 25,
          comptes: { remboursements: 3, credits: 3 },
          tuiles: { rembourse: '412,55 $', nbRemb: 3, emis: '280,00 $', nbCredits: 3,
            utilise: '45,00 $', solde: '135,00 $', nbActifs: 1 },
          lignes: [
            { id: 'cr1', numero: 'CRD-0002-011', refund: 'RMB-0002-102',
              client: 'Marie Tremblay', emisLe: '5 août 2026', commande: 'CMD-0002-22008',
              expiration: 'N’expire jamais', montant: '180,00 $', utilise: '45,00 $',
              solde: '135,00 $', soldeN: 135, statut: 'actif',
              usages: [{ date: '7 août 2026', commande: 'CMD-0002-22011', montant: '45,00 $' }] },
            { id: 'cr2', numero: 'CRD-0002-010', refund: '', client: 'Julie Gagnon',
              emisLe: '12 mars 2026', commande: '', expiration: '12 mars 2026',
              montant: '50,00 $', utilise: '0,00 $', solde: '50,00 $', soldeN: 50,
              statut: 'expire', usages: [] },
            { id: 'cr3', numero: 'CRD-0002-009', refund: '', client: 'Sophie Roy',
              emisLe: '2 janvier 2026', commande: '', expiration: 'N’expire jamais',
              montant: '50,00 $', utilise: '50,00 $', solde: '0,00 $', soldeN: 0,
              statut: 'epuise',
              usages: [{ date: '4 janvier 2026', commande: 'CMD-0002-21500', montant: '50,00 $' }] },
          ],
        },
        identite: IDENTITE,
      },
    },
    {
      nom: 'refus de droit',
      id: '',
      reponses: {
        'remboursements:liste': { ok: false, motif: 'droit' },
        identite: IDENTITE,
      },
    },
  ],

  // ── DÉPENSES D'ENTREPRISE ──────────────────────────────────────────────────
  // ⚠ FORME RÉELLE de depenses:donnees (cœur Expenses._depensesDonnees). Quatre
  // cas : la liste garnie, la période vide, la lecture seule (ni saisie ni zone
  // de dépôt) et le module absent.
  'depenses.js': [
    {
      // ⚠ `id: 'nouvelle'` OUVRE DIRECTEMENT LE FORMULAIRE : sans lui, aucun jeu
      // ne l'atteindrait (le garde-fou ne simule aucun clic) et la moitié utile
      // de la fenêtre resterait dans l'ombre. Mesuré avec une sonde.
      nom: 'liste garnie + formulaire ouvert',
      id: 'nouvelle',
      reponses: {
        'depenses:donnees': {
          ok: true, annee: 2026, mois: 0, categorie: '', periode: '2026',
          annees: ['2026', '2025'],
          moisNoms: ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet',
            'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'],
          categories: [
            { cle: 'pub', libelle: 'Publicité', ligne: '8521' },
            { cle: 'web', libelle: 'Site web, logiciels (SaaS)', ligne: '9270' },
            { cle: 'bureau', libelle: 'Fournitures et frais de bureau', ligne: '8811' },
            { cle: 'vehicule', libelle: 'Frais de véhicule à moteur', libelleEn: 'Motor vehicle expenses', ligne: '9281' },
          ],
          // Le registre des déplacements (expenses.js, 2026-10-02) : les véhicules
          // inscrits et les types de frais — libellés recopiés de vehicules.js.
          vehicules: VEH_DEPENSES, typesVehicule: TYPES_VEHICULE,
          paiements: [
            { cle: 'card', libelle: 'Carte de crédit / débit' },
            { cle: 'transfer', libelle: 'Virement / prélèvement' },
          ],
          peutAjouter: true, peutModifier: true, peutSupprimer: true, lectureAuto: true,
          total: '4 218,55 $', totalTps: '210,93 $', totalTvq: '420,80 $',
          nombre: 3, page: 0, pages: 1, taille: 25,
          lignes: [
            { id: 'exp1', date: '2026-08-04', dateFr: '2026-08-04', categorie: 'pub',
              categorieLbl: 'Publicité', ligne: '8521', description: 'Publicité Meta juillet',
              fournisseur: 'Meta Platforms', paiement: 'Carte de crédit / débit',
              montant: '1 200,00 $', montantN: 1200, tps: '60,00 $', tvq: '119,70 $',
              aTaxes: true, recu: true, usd: false },
            // ⚠ LE CAS USD : montant converti, pastille distincte.
            { id: 'exp2', date: '2026-07-28', dateFr: '2026-07-28', categorie: 'web',
              categorieLbl: 'Site web, logiciels (SaaS)', ligne: '9270',
              description: 'Namecheap — renouvellement nom de domaine', fournisseur: 'Namecheap',
              paiement: 'Carte de crédit / débit', montant: '28,55 $', montantN: 28.55,
              tps: '0,00 $', tvq: '0,00 $', aTaxes: false, recu: true, usd: true },
            // Sans reçu ni taxes : la ligne la plus dépouillée.
            { id: 'exp3', date: '2026-07-11', dateFr: '2026-07-11', categorie: 'bureau',
              categorieLbl: 'Fournitures et frais de bureau', ligne: '8811',
              description: 'Papeterie', fournisseur: '', paiement: 'Virement / prélèvement',
              montant: '2 990,00 $', montantN: 2990, tps: '0,00 $', tvq: '0,00 $',
              aTaxes: false, recu: false, usd: false },
          ],
        },
        'depenses:aOuvrir': { ok: true, id: '' },
        'depenses:lire': {
          ok: true, id: 'exp1', date: '2026-08-04', dateFr: '2026-08-04',
          categorie: 'pub', categorieLbl: 'Publicité', ligne: '8521',
          paiement: 'card', paiementLbl: 'Carte de crédit / débit',
          description: 'Publicité Meta juillet', fournisseur: 'Meta Platforms',
          montantN: 1200, tpsN: 60, tvqN: 119.7,
          montant: '1 200,00 $', tps: '60,00 $', tvq: '119,70 $', totalTTC: '1 379,70 $',
          aTaxes: true, recu: IMAGE, recuPdf: false,
          aRecu: true, usd: false, fxTaux: null, fxDate: '', fxApprox: false, origine: '',
        },
        'depenses:taxes': { ok: true, montant: 1000, tps: 50, tvq: 99.75 },
        'depenses:enregistrer': { ok: true, neuf: true, montant: '1 200,00 $', categorie: 'Publicité' },
        'depenses:supprimer': { ok: true, montant: '1 200,00 $', categorie: 'Publicité' },
        'depenses:recu': { ok: true, joint: true, pdf: false },
        'depenses:recuOuvrir': { ok: true },
        // ⚠ LE BROUILLON REPRIS : le cas qui dessine la bannière de reprise.
        'depenses:brouillonLire': { ok: true, ilYaMin: 7, recu: true,
          brouillon: { date: '2026-08-05', categorie: 'web', paiement: 'card',
            description: 'Render — facture', fournisseur: 'Render',
            montant: '3.51', tps: '0.00', tvq: '0.00', recu: true } },
        'depenses:brouillonEcrire': { ok: true, recu: true },
        'depenses:brouillonJeter': { ok: true },
        'depenses:convertir': { ok: true, taux: 1.4047, date: '2026-08-05', approx: false,
          source: 'Banque du Canada', montant: 12.35, tps: 0.62, tvq: null,
          origine: { montant: 8.79, tps: 0.44, tvq: null } },
        'depenses:facture': { ok: true, recu: true, lu: true, modele: 'llama-3.3-70b-versatile',
          source: 'texte du PDF', devise: 'USD', fxTaux: 1.3712, fxDate: '2026-07-28',
          fxApprox: false,
          champs: { date: '2026-07-28', fournisseur: 'Namecheap',
            description: 'Namecheap — renouvellement nom de domaine', categorie: 'web',
            montant: 28.55, tps: 0, tvq: 0 } },
        identite: IDENTITE,
      },
    },
    {
      // ⚠ LA QUESTION DE FERMETURE : elle ne s'atteint qu'après deux clics, donc
      // aucun jeu ne la dessinerait sans cet état d'ouverture. C'est le panneau
      // qui décide du sort d'une saisie — il ne peut pas rester non éprouvé.
      nom: 'question de fermeture',
      id: 'fermeture',
      reponses: {
        'depenses:donnees': {
          ok: true, annee: 2026, mois: 0, categorie: '', periode: '2026',
          annees: ['2026'], moisNoms: ['Janvier'],
          categories: [{ cle: 'web', libelle: 'Site web, logiciels (SaaS)', ligne: '9270' },
            { cle: 'autre', libelle: 'Autres dépenses', ligne: '9270' }],
          paiements: [{ cle: 'card', libelle: 'Carte de crédit / débit' }],
          peutAjouter: true, peutModifier: true, peutSupprimer: true, lectureAuto: true,
          total: '0,00 $', totalTps: '0,00 $', totalTvq: '0,00 $',
          nombre: 0, page: 0, pages: 1, taille: 25, lignes: [],
        },
        'depenses:brouillonLire': { ok: true, ilYaMin: 3, recu: true,
          brouillon: { date: '2026-08-05', categorie: 'web', paiement: 'card',
            description: 'Render — facture', fournisseur: 'Render',
            montant: '3.51', tps: '0.00', tvq: '0.00', recu: true } },
        'depenses:brouillonEcrire': { ok: true, recu: true },
        'depenses:brouillonJeter': { ok: true },
        identite: IDENTITE,
      },
    },
    {
      // ⚠ VIDE MAIS CHARGÉE — la période n'a rien, ce n'est pas une panne.
      nom: 'periode vide',
      id: '',
      reponses: {
        'depenses:donnees': {
          ok: true, annee: 2026, mois: 2, categorie: '', periode: 'Février 2026',
          annees: ['2026'], moisNoms: ['Janvier', 'Février'],
          categories: [{ cle: 'pub', libelle: 'Publicité', ligne: '8521' }],
          paiements: [{ cle: 'card', libelle: 'Carte de crédit / débit' }],
          peutAjouter: true, peutModifier: true, peutSupprimer: true,
          // ⚠ SANS CLÉ : la zone de dépôt doit le dire d'avance.
          lectureAuto: false,
          total: '0,00 $', totalTps: '0,00 $', totalTvq: '0,00 $',
          nombre: 0, page: 0, pages: 1, taille: 25, lignes: [],
        },
        identite: IDENTITE,
      },
    },
    {
      // ⚠ L'ANNUAIRE : un écran entier qui ne s'atteint qu'au clic. Sans état
      // d'ouverture, aucun jeu ne le dessinerait — troisième fois de la journée.
      nom: 'annuaire des fournisseurs',
      id: 'annuaire',
      reponses: {
        'depenses:donnees': {
          ok: true, annee: 2026, mois: 0, categorie: '', periode: '2026',
          annees: ['2026'], moisNoms: ['Janvier'],
          categories: [{ cle: 'web', libelle: 'Site web, logiciels (SaaS)', ligne: '9270' },
            { cle: 'pub', libelle: 'Publicité', ligne: '8521' }],
          paiements: [{ cle: 'card', libelle: 'Carte de crédit / débit' }],
          peutAjouter: true, peutModifier: true, peutSupprimer: true, lectureAuto: true,
          total: '0,00 $', totalTps: '0,00 $', totalTvq: '0,00 $',
          nombre: 0, page: 0, pages: 1, taille: 25, lignes: [],
        },
        'depenses:annuaire': {
          ok: true, total: 3, integres: 2, appris: 2, trouves: 3,
          page: 0, pages: 1, taille: 30, peutModifier: true,
          categories: [{ cle: 'web', libelle: 'Site web, logiciels (SaaS)', ligne: '9270' },
            { cle: 'pub', libelle: 'Publicité', ligne: '8521' }],
          lignes: [
            // Livré tel quel.
            { id: 'render', nom: '', categorie: 'web', categorieLbl: 'Site web, logiciels (SaaS)',
              ligne: '9270', flou: false, origine: 'integre', categorieBaseLbl: '' },
            // ⚠ CORRIGÉ : la correction RECOUVRE le classement livré, elle ne
            // l'efface pas — l'écran doit montrer les deux.
            { id: 'amazon', nom: 'Amazon.ca', categorie: 'web',
              categorieLbl: 'Site web, logiciels (SaaS)', ligne: '9270', flou: false,
              origine: 'corrige', categorieBaseLbl: 'Fournitures et frais de bureau' },
            // Ajouté à la main : aucun classement livré derrière.
            { id: 'atelierriviere', nom: 'Atelier Rivière', categorie: 'pub',
              categorieLbl: 'Publicité', ligne: '8521', flou: false,
              origine: 'appris', categorieBaseLbl: '' },
          ],
        },
        'depenses:annuaireEcrire': { ok: true, id: 'render', categorie: 'Site web, logiciels (SaaS)' },
        'depenses:annuaireRetirer': { ok: true, id: 'amazon', integre: true,
          categorie: 'Fournitures et frais de bureau' },
        // ⚠ FORME RÉELLE de verrou:prendre — un OBJET, jamais un booléen.
        'verrou:prendre': { ok: true, obtenu: true, horsLigne: false, parQui: '', par: 'bbrousseau' },
        'verrou:rendre': { ok: true },
        identite: IDENTITE,
      },
    },
    {
      nom: 'lecture seule',
      id: '',
      reponses: {
        'depenses:donnees': {
          ok: true, annee: 2026, mois: 0, categorie: '', periode: '2026',
          annees: ['2026'], moisNoms: ['Janvier'],
          categories: [{ cle: 'pub', libelle: 'Publicité', ligne: '8521' }],
          paiements: [{ cle: 'card', libelle: 'Carte de crédit / débit' }],
          peutAjouter: false, peutModifier: false, peutSupprimer: false, lectureAuto: false,
          total: '120,00 $', totalTps: '6,00 $', totalTvq: '11,97 $',
          nombre: 1, page: 0, pages: 1, taille: 25,
          lignes: [{ id: 'exp9', date: '2026-01-05', dateFr: '2026-01-05', categorie: 'pub',
            categorieLbl: 'Publicité', ligne: '8521', description: 'Annonce locale',
            fournisseur: '', paiement: 'Carte de crédit / débit', montant: '120,00 $',
            montantN: 120, tps: '6,00 $', tvq: '11,97 $', aTaxes: true, recu: false, usd: false }],
        },
        identite: IDENTITE,
      },
    },
    // ── LES FRAIS DE VÉHICULE (2026-10-02) ──────────────────────────────────
    // ⚠ La catégorie « vehicule » fait paraître DEUX champs (véhicule, type de
    // frais) qui n'existent pour aucune autre : sans un cas qui ouvre le
    // formulaire SUR cette catégorie, ils ne seraient dessinés par rien. Le
    // brouillon repris porte la catégorie — c'est le seul chemin sans clic.
    {
      nom: 'nouvelle dépense de véhicule (brouillon repris)',
      id: 'nouvelle',
      exige: ['id="f-veh"', 'id="f-tveh"', 'id="f-vehicules"'],
      reponses: {
        'depenses:donnees': {
          ok: true, annee: 2025, mois: 0, categorie: '', periode: '2025',
          annees: ['2025'], moisNoms: ['Janvier'],
          categories: [{ cle: 'vehicule', libelle: 'Frais de véhicule à moteur', libelleEn: 'Motor vehicle expenses', ligne: '9281' },
            { cle: 'autre', libelle: 'Autres dépenses', ligne: '9270' }],
          paiements: [{ cle: 'card', libelle: 'Carte de crédit / débit' }],
          vehicules: VEH_DEPENSES, typesVehicule: TYPES_VEHICULE,
          peutAjouter: true, peutModifier: true, peutSupprimer: true, lectureAuto: false,
          total: '0,00 $', totalTps: '0,00 $', totalTvq: '0,00 $',
          nombre: 0, page: 0, pages: 1, taille: 25, lignes: [],
        },
        'depenses:brouillonLire': { ok: true, ilYaMin: 4, recu: false,
          brouillon: { date: '2025-11-28', categorie: 'vehicule', paiement: 'card',
            description: 'Plein d’essence', fournisseur: 'Petro-Canada',
            montant: '72.40', tps: '3.62', tvq: '7.22', recu: false,
            vehiculeId: 'veh_civic', typeVehicule: 'essence' } },
        'depenses:brouillonEcrire': { ok: true, recu: false },
        'depenses:brouillonJeter': { ok: true },
        'depenses:enregistrer': { ok: true, neuf: true, montant: '72,40 $', categorie: 'Frais de véhicule à moteur' },
        identite: IDENTITE,
      },
    },
    {
      // Aucun véhicule inscrit : la liste est vide, et le formulaire le DIT —
      // la dépense se déclarera en entier.
      nom: 'nouvelle dépense de véhicule — aucun véhicule inscrit',
      id: 'nouvelle',
      exige: ['id="f-veh"', 'id="f-vehicules"'],
      reponses: {
        'depenses:donnees': {
          ok: true, annee: 2026, mois: 0, categorie: '', periode: '2026',
          annees: ['2026'], moisNoms: ['Janvier'],
          categories: [{ cle: 'vehicule', libelle: 'Frais de véhicule à moteur', libelleEn: 'Motor vehicle expenses', ligne: '9281' }],
          paiements: [{ cle: 'card', libelle: 'Carte de crédit / débit' }],
          vehicules: [], typesVehicule: TYPES_VEHICULE,
          peutAjouter: true, peutModifier: true, peutSupprimer: true, lectureAuto: false,
          total: '0,00 $', totalTps: '0,00 $', totalTvq: '0,00 $',
          nombre: 0, page: 0, pages: 1, taille: 25, lignes: [],
        },
        'depenses:brouillonLire': { ok: true, ilYaMin: 2, recu: false,
          brouillon: { date: '2026-09-12', categorie: 'vehicule', paiement: 'card',
            description: '', fournisseur: 'Shell', montant: '64.10', tps: '', tvq: '', recu: false,
            vehiculeId: '', typeVehicule: 'essence' } },
        'depenses:brouillonEcrire': { ok: true, recu: false },
        'depenses:brouillonJeter': { ok: true },
        identite: IDENTITE,
      },
    },
    {
      // ⚠ LA FICHE NE S'ATTEINT QU'AU CLIC : l'ouverture 'fiche' ouvre celle de
      // la première ligne. Une dépense de véhicule à 34,8 % — la fiche doit dire
      // le véhicule, le type, et la part déductible (expenses.js, _depenseLire).
      nom: 'fiche d’une dépense de véhicule (part d’affaires)',
      id: 'fiche',
      exige: ['Part déductible', 'Civic 2021'],
      reponses: {
        'depenses:donnees': {
          ok: true, annee: 2025, mois: 0, categorie: '', periode: '2025',
          annees: ['2025'], moisNoms: ['Janvier'],
          categories: [{ cle: 'vehicule', libelle: 'Frais de véhicule à moteur', libelleEn: 'Motor vehicle expenses', ligne: '9281' }],
          paiements: [{ cle: 'card', libelle: 'Carte de crédit / débit' }],
          vehicules: VEH_DEPENSES, typesVehicule: TYPES_VEHICULE,
          peutAjouter: true, peutModifier: true, peutSupprimer: true, lectureAuto: false,
          total: '72,40 $', totalTps: '3,62 $', totalTvq: '7,22 $',
          nombre: 1, page: 0, pages: 1, taille: 25,
          lignes: [{ id: 'e1', date: '2025-11-28', dateFr: '2025-11-28', categorie: 'vehicule',
            categorieLbl: 'Frais de véhicule à moteur', ligne: '9281', description: 'Plein d’essence',
            fournisseur: 'Petro-Canada', paiement: 'Carte de crédit / débit', montant: '72,40 $',
            montantN: 72.4, tps: '3,62 $', tvq: '7,22 $', aTaxes: true, recu: false, usd: false }],
        },
        'depenses:lire': {
          ok: true, id: 'e1', date: '2025-11-28', dateFr: '2025-11-28',
          categorie: 'vehicule', categorieLbl: 'Frais de véhicule à moteur', ligne: '9281',
          paiement: 'card', paiementLbl: 'Carte de crédit / débit',
          description: 'Plein d’essence', fournisseur: 'Petro-Canada',
          vehiculeId: 'veh_civic', typeVehicule: 'essence', part: 0.3477, deductible: '25,17 $',
          montantN: 72.4, tpsN: 3.62, tvqN: 7.22,
          montant: '72,40 $', tps: '3,62 $', tvq: '7,22 $', totalTTC: '83,24 $',
          aTaxes: true, recu: '', recuPdf: false, aRecu: false, usd: false,
          fxTaux: null, fxDate: '', fxApprox: false, origine: '',
        },
        identite: IDENTITE,
      },
    },
    {
      // Un repas : 50 %, sans aucun véhicule — la même ligne de part, l'autre raison.
      nom: 'fiche d’un repas (50 %)',
      id: 'fiche',
      exige: ['Part déductible'],
      reponses: {
        'depenses:donnees': {
          ok: true, annee: 2026, mois: 0, categorie: '', periode: '2026',
          annees: ['2026'], moisNoms: ['Janvier'],
          categories: [{ cle: 'repas', libelle: 'Repas et représentation (50 %)', libelleEn: 'Meals and entertainment (50%)', ligne: '8523' }],
          paiements: [{ cle: 'card', libelle: 'Carte de crédit / débit' }],
          vehicules: [], typesVehicule: TYPES_VEHICULE,
          peutAjouter: true, peutModifier: true, peutSupprimer: true, lectureAuto: false,
          total: '86,50 $', totalTps: '4,33 $', totalTvq: '8,63 $',
          nombre: 1, page: 0, pages: 1, taille: 25,
          lignes: [{ id: 'r1', date: '2026-05-14', dateFr: '2026-05-14', categorie: 'repas',
            categorieLbl: 'Repas et représentation (50 %)', ligne: '8523', description: 'Dîner avec un fournisseur',
            fournisseur: 'Le Café du Marché', paiement: 'Carte de crédit / débit', montant: '86,50 $',
            montantN: 86.5, tps: '4,33 $', tvq: '8,63 $', aTaxes: true, recu: true, usd: false }],
        },
        'depenses:lire': {
          ok: true, id: 'r1', date: '2026-05-14', dateFr: '2026-05-14',
          categorie: 'repas', categorieLbl: 'Repas et représentation (50 %)', ligne: '8523',
          paiement: 'card', paiementLbl: 'Carte de crédit / débit',
          description: 'Dîner avec un fournisseur', fournisseur: 'Le Café du Marché',
          vehiculeId: '', typeVehicule: '', part: 0.5, deductible: '43,25 $',
          montantN: 86.5, tpsN: 4.33, tvqN: 8.63,
          montant: '86,50 $', tps: '4,33 $', tvq: '8,63 $', totalTTC: '99,46 $',
          aTaxes: true, recu: IMAGE, recuPdf: false, aRecu: true, usd: false,
          fxTaux: null, fxDate: '', fxApprox: false, origine: '',
        },
        'depenses:recuOuvrir': { ok: true },
        identite: IDENTITE,
      },
    },
    // ── LA PART D'AFFAIRES D'UNE DÉPENSE À USAGE MIXTE (2026-10-02) ──────────
    // Un forfait cellulaire à 70 % : la fiche dit « Part déductible : 70 % → … »
    // (expenses.js, _depenseLire : partAffaires, part, deductible).
    {
      nom: 'fiche d’une dépense à usage mixte (70 %)',
      id: 'fiche',
      exige: ['Part déductible', 'Usage mixte'],
      reponses: {
        'depenses:donnees': {
          ok: true, annee: 2026, mois: 0, categorie: '', periode: '2026',
          annees: ['2026'], moisNoms: ['Janvier'],
          categories: [{ cle: 'telecom', libelle: 'Télécom, électricité (services)', libelleEn: 'Telephone and utilities', ligne: '9220' }],
          paiements: [{ cle: 'card', libelle: 'Carte de crédit / débit' }],
          vehicules: [], typesVehicule: TYPES_VEHICULE,
          peutAjouter: true, peutModifier: true, peutSupprimer: true, lectureAuto: false,
          total: '65,00 $', totalTps: '3,25 $', totalTvq: '6,48 $',
          nombre: 1, page: 0, pages: 1, taille: 25,
          lignes: [{ id: 't1', date: '2026-09-05', dateFr: '2026-09-05', categorie: 'telecom',
            categorieLbl: 'Télécom, électricité (services)', ligne: '9220', description: 'Forfait cellulaire septembre',
            fournisseur: 'Fizz', paiement: 'Carte de crédit / débit', montant: '65,00 $',
            montantN: 65, tps: '3,25 $', tvq: '6,48 $', aTaxes: true, recu: false, usd: false }],
        },
        'depenses:lire': {
          ok: true, id: 't1', date: '2026-09-05', dateFr: '2026-09-05',
          categorie: 'telecom', categorieLbl: 'Télécom, électricité (services)', ligne: '9220',
          paiement: 'card', paiementLbl: 'Carte de crédit / débit',
          description: 'Forfait cellulaire septembre', fournisseur: 'Fizz',
          vehiculeId: '', typeVehicule: '', partAffaires: 70, part: 0.7, deductible: '45,50 $',
          montantN: 65, tpsN: 3.25, tvqN: 6.48,
          montant: '65,00 $', tps: '3,25 $', tvq: '6,48 $', totalTTC: '74,73 $',
          aTaxes: true, recu: '', recuPdf: false, aRecu: false, usd: false,
          fxTaux: null, fxDate: '', fxApprox: false, origine: '',
        },
        identite: IDENTITE,
      },
    },
    {
      // Le formulaire, avec la part d'affaires reprise du brouillon.
      nom: 'nouvelle dépense à usage mixte (part d’affaires 70 %)',
      id: 'nouvelle',
      exige: ['id="f-part"', 'avec-part'],
      reponses: {
        'depenses:donnees': {
          ok: true, annee: 2026, mois: 0, categorie: '', periode: '2026',
          annees: ['2026'], moisNoms: ['Janvier'],
          categories: [{ cle: 'telecom', libelle: 'Télécom, électricité (services)', libelleEn: 'Telephone and utilities', ligne: '9220' },
            { cle: 'autre', libelle: 'Autres dépenses', ligne: '9270' }],
          paiements: [{ cle: 'card', libelle: 'Carte de crédit / débit' }],
          vehicules: [], typesVehicule: TYPES_VEHICULE,
          peutAjouter: true, peutModifier: true, peutSupprimer: true, lectureAuto: false,
          total: '0,00 $', totalTps: '0,00 $', totalTvq: '0,00 $',
          nombre: 0, page: 0, pages: 1, taille: 25, lignes: [],
        },
        'depenses:brouillonLire': { ok: true, ilYaMin: 1, recu: false,
          brouillon: { date: '2026-09-05', categorie: 'telecom', paiement: 'card',
            description: 'Forfait cellulaire septembre', fournisseur: 'Fizz',
            montant: '65.00', tps: '3.25', tvq: '6.48', recu: false, vehiculeId: '', typeVehicule: '', partAffaires: '70' } },
        'depenses:brouillonEcrire': { ok: true, recu: false },
        'depenses:brouillonJeter': { ok: true },
        identite: IDENTITE,
      },
    },
    {
      nom: 'module absent',
      id: '',
      reponses: {
        'depenses:donnees': { ok: false, motif: 'module_depenses' },
        identite: IDENTITE,
      },
    },
  ],

  // ── ÉDITEUR VISUEL (le dernier écran porté depuis le web) ──────────────────
  // ⚠ TROIS CAS, ET LE TROISIÈME EST LE PLUS UTILE. Un modèle garni éprouve le
  // plan de travail et l'inspecteur ; un modèle SANS élément éprouve l'écran
  // vide, qu'on n'écrit jamais tant qu'on ne l'a pas vu ; et l'APERÇU QUI N'A
  // PAS PU SE PEINDRE (rendable: false) éprouve le seul cas où l'éditeur ment
  // s'il se tait — on éditerait des poignées sur un fond vide en croyant que le
  // modèle l'est aussi.
  'promo-editeur.js': [
    {
      nom: 'modèle garni, aperçu peint',
      id: 'pp1',
      reponses: {
        'promo:modeleLire': {
          ok: true, rendable: true, image: IMAGE, detail: '',
          modele: {
            id: 'pp1', name: 'Étiquette prix — collection été', type: 'label',
            w: 2, h: 1, shape: 'rect', corner: 0.08, safe: 0.06,
            bg: { type: 'solid', color: '#ffffff', from: '#ffffff', to: '#efe6d8', angle: 135, src: '', fit: 'cover' },
            border: { w: 1, color: '#C49A6C', inset: 0.04 },
            elements: [
              { id: 'e1', kind: 'text', name: 'Titre', text: 'SANDRIZA',
                xPct: 10, yPct: 12, wPct: 80, hPct: 30, rot: 0, opacity: 100,
                locked: false, hidden: false, font: 'Playfair Display', fontPct: 22,
                weight: 700, color: '#111827', align: 'center', valign: 'middle' },
              { id: 'e2', kind: 'text', name: 'Prix', text: '49,00 $',
                xPct: 10, yPct: 52, wPct: 80, hPct: 34, rot: 0, opacity: 100,
                locked: false, hidden: false, font: 'Playfair Display', fontPct: 28,
                weight: 700, color: '#83570B', align: 'center', valign: 'middle' },
              // ⚠ UN ÉLÉMENT VERROUILLÉ ET UN MASQUÉ : ce sont les deux états que
              // le plan de travail doit dessiner AUTREMENT, et qu'on oublie.
              { id: 'e3', kind: 'image', name: 'Logo', src: '',
                xPct: 70, yPct: 4, wPct: 26, hPct: 26, rot: 0, opacity: 100,
                locked: true, hidden: false, fit: 'contain' },
              { id: 'e4', kind: 'text', name: 'Note interne', text: 'ne pas imprimer',
                xPct: 4, yPct: 82, wPct: 40, hPct: 14, rot: 0, opacity: 60,
                locked: false, hidden: true, font: 'Inter', fontPct: 10,
                weight: 400, color: '#6b7280', align: 'left', valign: 'middle' },
            ],
          },
        },
        'promo:modeleEcrire': { ok: true, nom: 'Étiquette prix — collection été', elements: 4, modifie: 1757625000000 },
        // ⚠ LA REPEINTURE D'UN MODÈLE NON ENREGISTRÉ : c'est elle qui rend un
        // élément AJOUTÉ visible. Sans elle, la fenêtre montrerait une poignée
        // par-dessus une image qui ne connaît pas encore cet élément.
        'promo:modeleApercu': { ok: true, rendable: true, image: IMAGE, detail: '' },
        // Les listes de l inspecteur viennent du SITE : une copie dans la
        // fenetre aurait propose un jour une police qui sort en Arial.
        'promo:reglages': { ok: true,
          polices: ['Inter', 'Playfair Display', 'Georgia', 'Times New Roman', 'Arial',
                    'Helvetica', 'Verdana', 'Trebuchet MS', 'Courier New', 'Impact'],
          teintes: ['#111827', '#ffffff', '#C49A6C', '#8a6a44', '#1e1b4b', '#7c3aed',
                    '#dc2626', '#16a34a', '#0ea5e9', '#f59e0b', '#6b7280', '#000000'] },
        // Le format a sa PROPRE porte : 'modeleEcrire' refuse w et h a dessein.
        'promo:redimensionner': { ok: true, w: 3, h: 1.5, dim: '3 × 1,5 po' },
        // Un élément NEUF vient toujours du site, défauts et identifiant compris.
        'promo:elementModele': { ok: true, element: { id: 'e9', kind: 'text', name: 'Texte',
          text: 'Votre texte', xPct: 12, yPct: 34, wPct: 76, hPct: 26, rot: 0, opacity: 100,
          locked: false, hidden: false, font: 'Playfair Display', fontPct: 20, weight: 700,
          color: '#111827', align: 'center', valign: 'middle' } },
        // ⚠ LA LOGOTHÈQUE PORTE DEUX ADRESSES PAR IMAGE, et le cas d'épreuve les
        // distingue : adresse = ce qui s'écrit au modèle, vignette = ce qui
        // s'affiche ici. Et il y a UNE ÉCARTÉE : la fenêtre doit le DIRE, sinon
        // on cherche une image qu'on croit avoir déposée.
        'promo:logos': { ok: true, total: 3, plafond: 60, ecartes: 1, logos: [
          { id: 'lg1', nom: 'Logo Sandriza', adresse: 'https://exemple/logos/lg1.png', vignette: IMAGE, w: 600, h: 200 },
          { id: 'lg2', nom: 'Sceau argile', adresse: 'https://exemple/logos/lg2.png', vignette: IMAGE, w: 400, h: 400 },
        ] },
        identite: IDENTITE,
      },
    },
    {
      nom: 'modèle sans aucun élément',
      id: 'pp5',
      reponses: {
        'promo:modeleLire': {
          ok: true, rendable: true, image: IMAGE, detail: '',
          modele: {
            id: 'pp5', name: 'Étiquette vierge', type: 'label',
            w: 2, h: 1, shape: 'rect', corner: 0, safe: 0.06,
            bg: { type: 'solid', color: '#ffffff' }, border: { w: 0, color: '#C49A6C', inset: 0.04 },
            elements: [],
          },
        },
        // ⚠ SUR UN MODÈLE VIDE, AJOUTER EST LE SEUL GESTE POSSIBLE : c'est donc
        // ici qu'il faut l'éprouver. Et la logothèque y est VIDE, pour voir
        // l'écran qui invite à importer plutôt qu'une grille déserte et muette.
        'promo:elementModele': { ok: true, element: { id: 'n1', kind: 'image', name: 'Image',
          src: '', fit: 'contain', xPct: 28, yPct: 12, wPct: 44, hPct: 44, rot: 0,
          opacity: 100, locked: false, hidden: false } },
        'promo:logos': { ok: true, total: 0, plafond: 60, ecartes: 0, logos: [] },
        // Les listes de l inspecteur viennent du SITE : une copie dans la
        // fenetre aurait propose un jour une police qui sort en Arial.
        'promo:reglages': { ok: true,
          polices: ['Inter', 'Playfair Display', 'Georgia', 'Times New Roman', 'Arial',
                    'Helvetica', 'Verdana', 'Trebuchet MS', 'Courier New', 'Impact'],
          teintes: ['#111827', '#ffffff', '#C49A6C', '#8a6a44', '#1e1b4b', '#7c3aed',
                    '#dc2626', '#16a34a', '#0ea5e9', '#f59e0b', '#6b7280', '#000000'] },
        'promo:modeleApercu': { ok: true, rendable: true, image: IMAGE, detail: '' },
        identite: IDENTITE,
      },
    },
    {
      nom: 'aperçu impossible — le canevas a été teint',
      id: 'pp2',
      reponses: {
        'promo:modeleLire': {
          ok: true, rendable: false, image: '', detail: 'une image du stockage a teint le canevas',
          modele: {
            id: 'pp2', name: 'Autocollant rond 2 po', type: 'sticker',
            w: 2, h: 2, shape: 'circle', corner: 0, safe: 0.06,
            bg: { type: 'solid', color: '#ffffff' }, border: { w: 0, color: '#C49A6C', inset: 0.04 },
            elements: [
              { id: 'f1', kind: 'text', name: 'Marque', text: 'SANDRIZA',
                xPct: 12, yPct: 40, wPct: 76, hPct: 20, rot: 0, opacity: 100,
                locked: false, hidden: false, font: 'Playfair Display', fontPct: 18,
                weight: 700, color: '#111827', align: 'center', valign: 'middle' },
            ],
          },
        },
        identite: IDENTITE,
      },
    },
    {
      // ⚠⚠ LE SEUL DEFAUT DE CET ECRAN QUI NE SE VOIT PAS A L OEIL : un code-barres
      // dont le contenu ne s encode pas en Code 128 se DESSINE quand meme. Il ne se
      // lit simplement jamais au lecteur, et on l apprend a la caisse, sur une
      // etiquette deja collee. La fenetre doit le DIRE — dans la liste ET dans
      // l inspecteur — et c est ce que ce cas eprouve.
      nom: 'code-barres qui ne se lira pas au lecteur',
      /* ⚠ CE SCÉNARIO OUVRE UNE SURCOUCHE, DONC TOUT LE FOND EST ESTOMPÉ ET
         EXEMPTÉ : le relevé de contraste n’y juge qu’une poignée de textes. Si la
         surcouche cessait de s’ouvrir, le rendu resterait maigre — et VERT. C’est
         exactement « un écran non regardé qui se lit comme un écran propre ».
         L’exigence ci-dessous est ce qui l’empêche. */
      exige: ['Code du produit'],
      id: 'pp7',
      reponses: {
        'promo:modeleLire': {
          ok: true, rendable: true, image: IMAGE, detail: '',
          modele: {
            id: 'pp7', name: 'Étiquette prix avec code', type: 'label',
            w: 2, h: 1, shape: 'rect', corner: 0, safe: 0.06,
            bg: { type: 'solid', color: '#ffffff' }, border: { w: 0, color: '#C49A6C', inset: 0.04 },
            elements: [
              { id: 'c1', kind: 'barcode', name: 'Code du produit', text: 'ROBE—ÉTÉ',
                showText: true, color: '#000000',
                xPct: 12, yPct: 55, wPct: 76, hPct: 32, rot: 0, opacity: 100,
                locked: false, hidden: false },
            ],
          },
        },
        'promo:modeleApercu': { ok: true, rendable: true, image: IMAGE, detail: '',
          codes: [{ id: 'c1', lisible: false }] },
        // Les listes de l inspecteur viennent du SITE : une copie dans la
        // fenetre aurait propose un jour une police qui sort en Arial.
        'promo:reglages': { ok: true,
          polices: ['Inter', 'Playfair Display', 'Georgia', 'Times New Roman', 'Arial',
                    'Helvetica', 'Verdana', 'Trebuchet MS', 'Courier New', 'Impact'],
          teintes: ['#111827', '#ffffff', '#C49A6C', '#8a6a44', '#1e1b4b', '#7c3aed',
                    '#dc2626', '#16a34a', '#0ea5e9', '#f59e0b', '#6b7280', '#000000'] },
        identite: IDENTITE,
      },
    },
  ],

  // ── CENTRE D'IMPRESSION (studio promo) ─────────────────────────────────────
  // ⚠ FORME RÉELLE de promo:donnees (cœur PromoPrint._promoDonnees). Quatre cas :
  // la liste garnie, le volet d'IMPRESSION (le seul qui atteigne l'aperçu, la
  // calibration et l'état de l'imprimante), la lecture seule, et l'imprimante
  // absente — qui doit se dire, pas se taire.
  'promo.js': [
    {
      nom: 'volet impression garni',
      id: 'impression',
      reponses: {
        'promo:donnees': {
          ok: true, peutModifier: true, charge: true,
          total: 2, trouves: 2, page: 0, pages: 1, taille: 12,
          kpis: { modeles: 2, formats: 11, imprimees: 1840, logos: 3 },
          lignes: [
            { id: 'pp1', nom: 'Étiquette prix — collection été', type: 'Étiquette',
              dim: '2 × 1 po', rond: false, w: 2, h: 1, elements: 4,
              modifie: 1786200000000, planches: 1, vignette: IMAGE, rendable: true },
            // ⚠ LE MODÈLE QU'ON NE PEUT PAS RENDRE : une de ses images a teinté le
            // canevas. La fenêtre doit le DIRE — c'est ce qui empêchera de l'imprimer.
            { id: 'pp2', nom: 'Autocollant rond 2 po', type: 'Autocollant',
              dim: 'Ø 2 po', rond: true, w: 2, h: 2, elements: 2,
              modifie: 1786100000000, planches: 1, vignette: '', rendable: false },
          ],
          formats: [
            { cle: 'lbl2x1', id: '', nom: 'Étiquette prix', type: 'Étiquette',
              dim: '2 × 1 po', rond: false, perso: false, planches: 0 },
            { cle: 'c:fmt1', id: 'fmt1', nom: 'Étiquette bijou', type: 'Étiquette',
              dim: '1,5 × 0,75 po', rond: false, perso: true, planches: 0 },
          ],
        },
        'promo:apercu': { ok: true, image: IMAGE, rendable: true, detail: '',
          planches: [{ id: 'av5160', nom: 'Avery 5160 — 2,625 × 1 po (30/feuille)', parFeuille: 30 }] },
        'promo:imprimante': { ok: true, prete: true, imprimante: 'Zebra ZD410', dpi: 300,
          motif: '', message: 'Prêt — impression sans fenêtre sur « Zebra ZD410 ».' },
        'promo:calibration': { ok: true, echelle: 100, decX: 0, decY: 0, rendu: '600 × 300 px' },
        'promo:calibrer': { ok: true, echelle: 101, decX: 0, decY: 0, rendu: '606 × 303 px' },
        'promo:lot': { ok: true, envoyees: 25, imprimante: 'Zebra ZD410', dpi: 300 },
        'promo:dupliquer': { ok: true, id: 'pp3', nom: 'Étiquette prix — collection été (copie)' },
        'promo:supprimer': { ok: true, nom: 'Autocollant rond 2 po', dim: 'Ø 2 po' },
        'promo:formatEcrire': { ok: true, nom: 'Étiquette bijou', dim: '1,5 × 0,75 po' },
        'promo:formatSupprimer': { ok: true, nom: 'Étiquette bijou', dim: '1,5 × 0,75 po' },
        'promo:nouveau': { ok: true, id: 'pp4', nom: 'Étiquette prix 2 × 1 po', dim: '2 × 1 po' },
        'promo:editeur': { ok: true, nom: 'Étiquette prix — collection été' },
        /* ⚠ UN MODÈLE D'ÉPREUVE QUI RESSEMBLE AU PRODUIT, pas un objet vide : deux
           éléments, une géométrie en pourcentages, un fond et une bordure. Un jeu
           qui ne rend qu'un `ok` laisserait l'éditeur dessiner un plan de travail
           SANS RIEN DESSUS — et c'est cet écran-là que les bancs mesureraient, en
           le prenant pour l'écran réel. */
        'promo:modeleLire': { ok: true, rendable: true, image: '', modele: {
          id: 'pp1', name: 'Étiquette prix — collection été', type: 'label',
          w: 2, h: 1, shape: 'rect', corner: 0.08, safe: 0.06,
          bg: { type: 'solid', color: '#ffffff', from: '#ffffff', to: '#efe6d8', angle: 135, src: '', fit: 'cover' },
          border: { w: 1, color: '#C49A6C', inset: 0.04 },
          elements: [
            { id: 'e1', kind: 'text', name: 'Titre', text: 'SANDRIZA',
              xPct: 10, yPct: 12, wPct: 80, hPct: 30, rot: 0, opacity: 100,
              locked: false, hidden: false, font: 'Playfair Display', fontPct: 22,
              weight: 700, color: '#111827', align: 'center', valign: 'middle' },
            { id: 'e2', kind: 'text', name: 'Prix', text: '49,00 $',
              xPct: 10, yPct: 52, wPct: 80, hPct: 34, rot: 0, opacity: 100,
              locked: false, hidden: false, font: 'Playfair Display', fontPct: 28,
              weight: 700, color: '#83570B', align: 'center', valign: 'middle' },
          ],
        } },
        'promo:modeleEcrire': { ok: true, nom: 'Étiquette prix — collection été', elements: 2, modifie: 1757625000000 },
        'promo:planche': { ok: true, planche: 'Avery 5160 — 2,625 × 1 po (30/feuille)', parFeuille: 30 },
        identite: IDENTITE,
      },
    },
    {
      // ⚠ L'IMPRIMANTE ABSENTE SE DIT. Un volet d'impression muet là-dessus
      // laisserait appuyer sur « Lancer » pour rien.
      // ⚠ `id: 'impression'` OUVRE DIRECTEMENT LE VOLET D'IMPRESSION. Sans lui,
      // aucun de ces cas ne l'atteindrait : le garde-fou ne simule aucun clic, et
      // la fenêtre s'ouvre sur l'onglet Modèles.
      nom: 'imprimante absente (volet impression)',
      id: 'impression',
      reponses: {
        'promo:donnees': {
          ok: true, peutModifier: true, charge: true,
          total: 1, trouves: 1, page: 0, pages: 1, taille: 12,
          kpis: { modeles: 1, formats: 10, imprimees: 0, logos: 0 },
          lignes: [{ id: 'pp1', nom: 'Carte d’affaires', type: "Carte d'affaires",
            dim: '3,5 × 2 po', rond: false, w: 3.5, h: 2, elements: 6,
            modifie: 1786200000000, planches: 1, vignette: IMAGE, rendable: true }],
          formats: [],
        },
        'promo:apercu': { ok: true, image: IMAGE, rendable: true, planches: [] },
        'promo:imprimante': { ok: true, prete: false, imprimante: '', dpi: 203,
          motif: 'no_printer',
          message: 'Aucune imprimante d’étiquettes choisie sur ce poste. Configuration → Imprimantes.' },
        'promo:calibration': { ok: true, echelle: 100, decX: 0, decY: 0, rendu: '711 × 406 px' },
        identite: IDENTITE,
      },
    },
    {
      nom: 'lecture seule',
      id: '',
      reponses: {
        'promo:donnees': {
          ok: true, peutModifier: false, charge: true,
          total: 0, trouves: 0, page: 0, pages: 1, taille: 12,
          kpis: { modeles: 0, formats: 10, imprimees: 0, logos: 0 },
          lignes: [], formats: [],
        },
        identite: IDENTITE,
      },
    },
    {
      nom: 'module absent',
      id: '',
      reponses: {
        'promo:donnees': { ok: false, motif: 'module_promo' },
        identite: IDENTITE,
      },
    },
  ],

  // ── PHOTOS (médiathèque) ───────────────────────────────────────────────────
  // ⚠ FORME RÉELLE de photos:donnees (cœur Photos._photosDonnees). Trois cas,
  // parce qu'ils ne traversent pas le même dessin : garnie (tableau + tuiles +
  // zone de dépôt), lecture seule (bandeau, boutons désarmés, pas de dépôt) et
  // médiathèque vide (le message « aucune photo », qui n'est PAS le message de
  // chargement).
  'photos.js': [
    {
      nom: 'mediatheque garnie',
      id: '',
      // (2026-11-28) sans photo choisie, la barre de sélection est dessinée INVISIBLE (sa place gardée) : cocher une
      // case ne doit plus rétrécir la zone ni changer le nombre de lignes par page.
      exige: ['lot reserve'],
      reponses: {
        'photos:donnees': {
          ok: true, charge: true, peutModifier: true, bureau: true,
          total: 3, trouvees: 3, liees: 1, isolees: 2, poidsTotal: 271360,
          page: 0, pages: 1, taille: 24,
          lignes: [
            // Rangée, isolée, attachée à un article : la ligne la plus complète.
            { id: 'ph_a1', code: 'PH-000003', nom: 'robe-lin-devant.jpg',
              apercu: 'https://exemple.invalid/phototheque/a1.webp', enAttente: false,
              isole: true, fond: 'studio', lieId: 'p_0007', lieNom: 'Robe en lin',
              lieSku: 'ROB-000123', poids: 90112, poidsSrc: 6291456, statut: 'liée' },
            // Rangée, isolée, pas encore attachée.
            { id: 'ph_a2', code: 'PH-000002', nom: 'chemisier.png',
              apercu: 'https://exemple.invalid/phototheque/a2.webp', enAttente: false,
              isole: true, fond: '', lieId: null, lieNom: '', lieSku: '',
              poids: 88064, poidsSrc: 2400000, statut: 'isolé' },
            // ⚠ LE CAS QUI N'A PAS D'IMAGE : le dépôt a échoué, l'entrée n'a donc
            // aucune adresse. La fenêtre doit le DIRE, pas afficher un cadre vide.
            { id: 'ph_a3', code: 'PH-000001', nom: 'jupe-plissee.heic',
              apercu: '', enAttente: true, isole: false, fond: '', lieId: null,
              lieNom: '', lieSku: '', poids: 93184, poidsSrc: 93184, statut: 'non rangée' },
          ],
          fonds: [{ cle: 'studio', libelle: '🤍 Studio' }, { cle: 'jardin', libelle: '🌿 Jardin fleuri' }],
        },
        'photos:produits': { ok: true, total: 2, produits: [
          { id: 'p_0007', nom: 'Robe en lin', sku: 'ROB-000123',
            image: 'https://exemple.invalid/products/p7.webp', enVente: true },
          { id: 'p_0008', nom: 'Jupe plissée', sku: 'JUP-000045', image: '', enVente: false },
        ] },
        'photos:isoler': { ok: true, photo: { id: 'ph_a3', code: 'PH-000001', nom: 'jupe-plissee.heic',
          apercu: 'https://exemple.invalid/phototheque/a3.webp', enAttente: false, isole: true,
          fond: '', lieId: null, lieNom: '', lieSku: '', poids: 91000, poidsSrc: 93184, statut: 'isolé' } },
        'photos:fond': { ok: true, photo: { id: 'ph_a2', code: 'PH-000002', nom: 'chemisier.png',
          apercu: 'https://exemple.invalid/phototheque/a2b.webp', enAttente: false, isole: true,
          fond: 'jardin', lieId: null, lieNom: '', lieSku: '', poids: 90000, poidsSrc: 2400000,
          statut: 'isolé' } },
        'photos:attacher': { ok: true, code: 'PH-000002', produit: 'Robe en lin', sku: 'ROB-000123',
          photo: { id: 'ph_a2', code: 'PH-000002', nom: 'chemisier.png',
            apercu: 'https://exemple.invalid/phototheque/a2.webp', enAttente: false, isole: true,
            fond: '', lieId: 'p_0007', lieNom: 'Robe en lin', lieSku: 'ROB-000123',
            poids: 88064, poidsSrc: 2400000, statut: 'liée' } },
        'photos:importer': { ok: true, rangee: true, photo: { id: 'ph_a4', code: 'PH-000004',
          nom: 'nouvelle.jpg', apercu: 'https://exemple.invalid/phototheque/a4.webp',
          enAttente: false, isole: false, fond: '', lieId: null, lieNom: '', lieSku: '',
          poids: 87000, poidsSrc: 5100000, statut: 'importée' } },
        'photos:supprimer': { ok: true, code: 'PH-000001', lie: false },
        'photos:supprimerLot': { ok: true, retirees: ['ph_a1'], refusees: {}, codes: { ph_a1: 'PH-000001' } },
        'photos:vider': { ok: true, retirees: 3, echecs: 0 },
        'photos:usb': { ok: true, trouvees: 12, importees: 12, lecteur: 'E:' },
        'photos:enregistrer': { ok: true, code: 'PH-000003', fichier: 'PH-000003.png' },
        identite: IDENTITE,
      },
    },
    {
      nom: 'lecture seule',
      id: '',
      reponses: {
        'photos:donnees': {
          ok: true, charge: true, peutModifier: false, bureau: false,
          total: 1, trouvees: 1, liees: 0, isolees: 0, poidsTotal: 88064,
          page: 0, pages: 1, taille: 24,
          lignes: [{ id: 'ph_b1', code: 'PH-000001', nom: 'essai.jpg',
            apercu: 'https://exemple.invalid/phototheque/b1.webp', enAttente: false,
            isole: false, fond: '', lieId: null, lieNom: '', lieSku: '',
            poids: 88064, poidsSrc: 0, statut: 'importée' }],
          fonds: [],
        },
        identite: IDENTITE,
      },
    },
    {
      // ⚠ VIDE MAIS CHARGÉE — à ne pas confondre avec « pas encore lue ».
      nom: 'mediatheque vide',
      id: '',
      reponses: {
        'photos:donnees': {
          ok: true, charge: true, peutModifier: true, bureau: true,
          total: 0, trouvees: 0, liees: 0, isolees: 0, poidsTotal: 0,
          page: 0, pages: 1, taille: 24, lignes: [], fonds: [],
        },
        identite: IDENTITE,
      },
    },
    {
      nom: 'module absent',
      id: '',
      reponses: {
        'photos:donnees': { ok: false, motif: 'module_photos' },
        identite: IDENTITE,
      },
    },
    {
      // ⚠ L ASSISTANT DE TRAITEMENT EN LOT : ses trois etapes ne s atteignent
      // qu au clic. Sans ce jeu, elles seraient dessinees pour la premiere fois
      // en production — c est exactement le trou qu on a paye sur l annuaire.
      nom: 'assistant · sources',
      reponses: {
        'photos:donnees': { ok: true, charge: true, peutModifier: true, bureau: true,
          total: 0, trouvees: 0, liees: 0, isolees: 0, poidsTotal: 0,
          page: 0, pages: 1, taille: 24, lignes: [], fonds: [] },
        'lot:sources': { ok: true, lecteurs: [
          { lecteur: 'D:', photos: [
            { chemin: 'D:\DCIM\IMG_0064.JPG', nom: 'IMG_0064.JPG', octets: 5368709, modifie: 1786000000000 },
            { chemin: 'D:\DCIM\IMG_0065.JPG', nom: 'IMG_0065.JPG', octets: 4194304, modifie: 1785900000000 },
          ] },
        ] },
        'lot:vignette': { ok: true, image: 'data:image/png;base64,iVBORw0KGgo=' },
        identite: IDENTITE,
      },
    },
  ],

  // ── RECHERCHES SANS RÉSULTAT ───────────────────────────────────────────────
  /* ⚠ TROIS JEUX, PARCE QUE CETTE FENÊTRE A TROIS ÉTATS QUI NE SE RESSEMBLENT
     PAS : rien en cours, un transfert en transit (le volet Recevoir), et un
     historique portant un ÉCART. Le troisième est celui qui compte — c'est la
     seule vue où le nombre manquant et son motif sont dessinés, et un jeu qui
     ne l'atteindrait pas laisserait la partie la plus importante de l'écran
     non éprouvée tout en affichant « sain ». */
  'transferts.js': [
    {
      nom: 'un transfert en transit',
      id: '',
      reponses: {
        'transfert:donnees': {
          ok: true, peutEcrire: true,
          motifs: [
            { v: 'perte', l: 'Perte (jamais arrivé)' },
            { v: 'casse', l: 'Casse / abîmé au transport' },
            { v: 'comptage', l: 'Erreur de comptage au départ' },
          ],
          entrepots: [{ id: 'wh_A', code: 'A1', nom: 'Entrepôt A' }, { id: 'wh_B', code: 'B1', nom: 'Boutique' }],
          transferts: [{
            id: 'trf_1', etat: 'transit', productId: 'p1', cle: 'M-Rouge',
            nom: 'Robe Aurore', sku: 'ROB-001-M-RGE',
            de: 'wh_A', vers: 'wh_B', deNom: 'A1', versNom: 'B1',
            quantite: 10, partiLe: '2026-08-22T14:05:00Z', partiPar: 'Banc Essai',
            note: 'Réassort boutique', quantiteRecue: null, ecart: null,
            motifEcart: null, motifLbl: '', noteEcart: '', recuLe: null, recuPar: '',
          }],
        },
        'transfert:candidats': { ok: true, lignes: [] },
        identite: IDENTITE,
      },
    },
    {
      // ⚠ LE JEU QUI COMPTE : l'historique avec un écart NOMMÉ.
      nom: 'historique avec écart',
      // ⚠ `id: 'histo'` OUVRE DIRECTEMENT L'ONGLET. Le contrôle ne clique pas :
      // sans cette porte, cette vue n'était jamais dessinée et le jeu ne
      // prouvait rien (vérifié par une variable libre injectée dans vueHisto).
      id: 'histo',
      reponses: {
        'transfert:donnees': {
          ok: true, peutEcrire: true,
          motifs: [{ v: 'casse', l: 'Casse / abîmé au transport' }],
          entrepots: [{ id: 'wh_A', code: 'A1', nom: 'Entrepôt A' }, { id: 'wh_B', code: 'B1', nom: 'Boutique' }],
          transferts: [
            {
              id: 'trf_2', etat: 'recu', productId: 'p1', cle: 'S-Rouge',
              nom: 'Robe Aurore', sku: 'ROB-001-S-RGE',
              de: 'wh_A', vers: 'wh_B', deNom: 'A1', versNom: 'B1',
              quantite: 10, partiLe: '2026-08-20T09:00:00Z', partiPar: 'Banc Essai',
              note: '', quantiteRecue: 7, ecart: 3, motifEcart: 'casse',
              motifLbl: 'Casse / abîmé au transport', noteEcart: 'Boîte écrasée',
              recuLe: '2026-08-21T11:30:00Z', recuPar: 'Banc Essai',
            },
            {
              id: 'trf_3', etat: 'annule', productId: 'p2', cle: 'L-Noir',
              nom: 'Manteau Long', sku: 'MAN-002-L-NOI',
              de: 'wh_B', vers: 'wh_A', deNom: 'B1', versNom: 'A1',
              quantite: 2, partiLe: '2026-08-19T08:00:00Z', partiPar: 'Banc Essai',
              note: '', quantiteRecue: null, ecart: null, motifEcart: null,
              motifLbl: '', noteEcart: 'Erreur de saisie',
              recuLe: '2026-08-19T08:10:00Z', recuPar: 'Banc Essai',
            },
          ],
        },
        'transfert:candidats': { ok: true, lignes: [] },
        identite: IDENTITE,
      },
    },
    {
      nom: 'aucun entrepôt configuré',
      id: '',
      reponses: {
        'transfert:donnees': { ok: true, peutEcrire: true, motifs: [], entrepots: [], transferts: [] },
        'transfert:candidats': { ok: true, lignes: [] },
        identite: IDENTITE,
      },
    },
  ],

  /* ── BONS DE COMMANDE FOURNISSEURS (2026-10-27) ────────────────────────────
     ⚠ TROIS JEUX, UN PAR ONGLET : le contrôle ne clique pas, et chaque onglet a son dessin propre — les
     cartes « en cours » (avec un bon reçu en partie), les propositions par fournisseur (dont un groupe SANS
     fournisseur, qui dessine le sélecteur) et l'historique (un bon clos avec son motif). */
  'bons-commande.js': (() => {
    const bons = [
      { id: 'bc_1', numero: 'BC-0001', etat: 'partiel', etatLbl: 'Reçu en partie', fournisseurId: 'sup1', fournisseurNom: 'Atelier X',
        note: 'Livrer avant le 15', creeLe: '2026-10-20T14:00:00Z', creePar: 'Banc Essai', envoyeLe: '2026-10-20T15:00:00Z', envoyePar: 'Banc Essai',
        lignes: [{ productId: 'p1', cle: 'M-Rouge', nom: 'Robe Aurore', sku: 'ROB-001-M-RGE', quantite: 10, cout: 12.5, recue: 6 },
                 { productId: 'p1', cle: 'S-Rouge', nom: 'Robe Aurore', sku: 'ROB-001-S-RGE', quantite: 4, cout: 12.5, recue: 4 }],
        nbLignes: 2, unites: 14, recues: 10, reste: 4, total: 175 },
      { id: 'bc_2', numero: 'BC-0002', etat: 'brouillon', etatLbl: 'Brouillon', fournisseurId: 'sup2', fournisseurNom: 'Tissus Y',
        note: '', creeLe: '2026-10-27T10:00:00Z', creePar: 'Banc Essai', envoyeLe: null, envoyePar: '',
        lignes: [{ productId: 'p2', cle: 'L-Noir', nom: 'Manteau Long', sku: 'MAN-002-L-NOI', quantite: 3, cout: 40, recue: 0 }],
        nbLignes: 1, unites: 3, recues: 0, reste: 3, total: 120 },
      { id: 'bc_3', numero: 'BC-0003', etat: 'clos', etatLbl: 'Clos', fournisseurId: 'sup1', fournisseurNom: 'Atelier X',
        note: '', creeLe: '2026-09-01T10:00:00Z', creePar: 'Banc Essai', envoyeLe: '2026-09-01T11:00:00Z', envoyePar: 'Banc Essai',
        closLe: '2026-09-20T10:00:00Z', closPar: 'Banc Essai', motifCloture: 'Rupture chez le fournisseur',
        lignes: [{ productId: 'p1', cle: 'M-Rouge', nom: 'Robe Aurore', sku: 'ROB-001-M-RGE', quantite: 8, cout: 12.5, recue: 5 }],
        nbLignes: 1, unites: 8, recues: 5, reste: 3, total: 100 },
    ];
    const donnees = { ok: true, peutEcrire: true, etats: [], bons,
      fournisseurs: [{ id: 'sup1', nom: 'Atelier X' }, { id: 'sup2', nom: 'Tissus Y' }] };
    const propositions = { ok: true, peutEcrire: true, fournisseurs: donnees.fournisseurs, groupes: [
      { fournisseurId: 'sup1', fournisseurNom: 'Atelier X', inconnu: false, total: 50,
        lignes: [{ productId: 'p1', cle: 'L-Rouge', nom: 'Robe Aurore', sku: 'ROB-001-L-RGE', stock: 0, seuil: 2, enCommande: 0, quantite: 4, cout: 12.5 }] },
      { fournisseurId: '', fournisseurNom: '', inconnu: false, total: 0,
        lignes: [{ productId: 'p3', cle: 'M-Vert', nom: 'Jupe Plissée', sku: '', stock: 1, seuil: 3, enCommande: 2, quantite: 3, cout: 0 }] },
    ] };
    const chercher = { ok: true, total: 3, lignes: [
      { productId: 'p1', cle: 'XL-Rouge', nom: 'Robe Aurore', taille: 'XL', couleur: 'Rouge', sku: 'ROB-001-XL-RGE', stock: 5, cout: 12.5, fournisseurId: 'sup1' },
      { productId: 'p2', cle: 'M-Noir', nom: 'Manteau Long à capuchon doublé de laine', taille: 'M', couleur: 'Noir', sku: 'MAN-002-M-NOI', stock: 0, cout: 40, fournisseurId: 'sup2' },
      { productId: 'p2', cle: 'S-Noir', nom: 'Manteau Long à capuchon doublé de laine', taille: 'S', couleur: 'Noir', sku: 'MAN-002-S-NOI', stock: 2, cout: 40, fournisseurId: 'sup2' }] };
    const rep = { 'bc:donnees': donnees, 'bc:propositions': propositions, 'bc:chercher': chercher, 'bc:voeu': { ok: true, voeu: '' }, identite: IDENTITE };
    return [
      { nom: 'en cours (un bon reçu en partie, un brouillon)', id: '', reponses: rep },
      { nom: 'à commander (un groupe sans fournisseur)', id: 'proposer', reponses: rep },
      { nom: 'historique (un bon clos avec son motif)', id: 'histo', reponses: rep },
    ];
  })(),

  /* ── IMAGES DES PRODUITS ───────────────────────────────────────────────────
     ⚠ DEUX JEUX, ET LE SECOND N'EST PAS DÉCORATIF. Cette fenêtre a deux états
     qui ne partagent AUCUN dessin : « il reste des fiches » (les compteurs, le
     tableau, le bouton actif) et « rien à déplacer » (le pavé vert, le bouton
     éteint). Le second est celui qu'on verra le plus souvent une fois la
     migration faite — et c'est justement celui qu'un jeu unique laisserait non
     éprouvé, en affichant « sain ». */
  'images.js': [
    {
      nom: 'des fiches portent encore leur image collée',
      id: '',
      reponses: {
        'images:etat': {
          ok: true, produits: 148, champs: 402, base64: 7, octets: 5242880,
          fiches: [
            { id: 'p_aurore', nom: 'Robe Aurore', sku: 'RB-AUR-01', champs: 4, octets: 3145728 },
            { id: 'p_lin', nom: 'Chemisier de lin', sku: 'HT-LIN-03', champs: 2, octets: 1572864 },
            { id: 'p_ceint', nom: 'Ceinture tressée', sku: '', champs: 1, octets: 524288 },
          ],
        },
        identite: IDENTITE,
      },
    },
    {
      nom: 'plus rien à déplacer',
      id: '',
      reponses: {
        'images:etat': { ok: true, produits: 148, champs: 402, base64: 0, octets: 0, fiches: [] },
        identite: IDENTITE,
      },
    },
  ],

  /* ══ CORBEILLE DES COMMANDES (#113) ═══════════════════════════════════════
     ⚠ FORME REELLE de commandes:corbeille:liste et :fiche (coeurs
     Admin._corbeilleListeCoeur / _corbeilleFicheCoeur).
     ⚠ LE PREMIER JEU PORTE UN DOSSIER DONT LE REMBOURSEMENT SQUARE EST PARTI :
     c est le cas qui doit se voir, pas celui qui se voit facilement. Un jeu
     d essai qui ne montre que le cas simple laisse le cas grave sans image. */
  'corbeille.js': [
    {
      nom: 'deux dossiers, dont un deja rembourse',
      id: '',
      reponses: {
        'commandes:corbeille:liste': {
          ok: true, peutRestaurer: true,
          dossiers: [
            {
              id: 'corb_0002', orderId: 'ord_0207', orderNumber: 'CMD-0207',
              supprimeeLe: '2026-09-14T15:12:00.000Z', parNom: 'Bruno Brousseau',
              motif: '', client: 'Jean Tremblay', total: 189.75, dejaPresente: false,
              pieces: { factures: 1, remboursements: 1, credits: 2, retours: 1, billets: 0, lignesStock: 2 },
              squareRembourse: true, squareMontant: 149.75,
            },
            {
              id: 'corb_0001', orderId: 'ord_0198', orderNumber: 'CMD-0198',
              supprimeeLe: '2026-09-12T09:40:00.000Z', parNom: 'Bruno Brousseau',
              motif: 'doublon', client: 'Marie Gagnon', total: 62.10, dejaPresente: true,
              pieces: { factures: 1, remboursements: 0, credits: 0, retours: 0, billets: 0, lignesStock: 1 },
              squareRembourse: false, squareMontant: 0,
            },
          ],
        },
        'commandes:corbeille:fiche': {
          ok: true, peutRestaurer: true, dejaPresente: false,
          dossier: {
            id: 'corb_0002', orderId: 'ord_0207', orderNumber: 'CMD-0207',
            supprimeeLe: '2026-09-14T15:12:00.000Z',
            parNom: 'Bruno Brousseau', parCourriel: 'b@sandriza.com', motif: '',
            commande: {
              id: 'ord_0207', orderNumber: 'CMD-0207', total: 189.75,
              createdAt: '2026-09-02T14:05:00.000Z',
              shipping: { firstName: 'Jean', lastName: 'Tremblay', email: 'jean@example.com' },
              items: [{ productId: 'prd_0031', size: 'M', color: 'noir', quantity: 1 },
                      { productId: 'prd_0044', size: 'L', color: 'ivoire', quantity: 2 }],
            },
            factures: [{ id: 'inv_0155' }],
            remboursements: [{ id: 'rfd_0042' }],
            creditsNes: [{ id: 'crd_0018' }],
            creditsUtilises: [{ id: 'crd_0009' }],
            billets: [],
            retoursActifs: [{ id: 'ret_0021' }],
            retoursArchives: [],
            stock: [{ productId: 'prd_0031', cle: 'M-noir', avant: 3, apres: 4, quantite: 1 },
                    { productId: 'prd_0044', cle: 'L-ivoire', avant: 0, apres: 2, quantite: 2 }],
            square: { etat: 'initie', montant: 149.75 },
          },
        },
        'commandes:corbeille:restaurer': {
          ok: true,
          rapport: {
            orderNumber: 'CMD-0207',
            remis: { commande: 1, factures: 1, remboursements: 1, creditsRecrees: 1,
                     creditsRepris: 1, billets: 0, retoursActifs: 1, retoursArchives: 0,
                     stock: 3, lignesStock: 2 },
            manque: [{ quoi: 'square', montant: 149.75 }],
          },
        },
        'commandes:corbeille:purger': { ok: true, photos: 1 },
        identite: IDENTITE,
      },
    },
    {
      nom: 'corbeille vide',
      id: '',
      reponses: {
        'commandes:corbeille:liste': { ok: true, peutRestaurer: true, dossiers: [] },
        identite: IDENTITE,
      },
    },
    {
      /* ⚠ LECTURE SEULE : le role voit la corbeille mais ne peut ni remettre ni
         purger. L ecran doit alors ne montrer AUCUN bouton d action, et le dire. */
      nom: 'consultation seulement',
      id: '',
      reponses: {
        'commandes:corbeille:liste': {
          ok: true, peutRestaurer: false,
          dossiers: [{
            id: 'corb_0002', orderId: 'ord_0207', orderNumber: 'CMD-0207',
            supprimeeLe: '2026-09-14T15:12:00.000Z', parNom: 'Bruno Brousseau',
            motif: '', client: 'Jean Tremblay', total: 189.75, dejaPresente: false,
            pieces: { factures: 1, remboursements: 0, credits: 0, retours: 0, billets: 0, lignesStock: 1 },
            squareRembourse: false, squareMontant: 0,
          }],
        },
        identite: IDENTITE,
      },
    },
    {
      nom: 'refus de droit',
      id: '',
      reponses: {
        'commandes:corbeille:liste': { ok: false, motif: 'droit' },
        identite: IDENTITE,
      },
    },
  ],

  // La recherche partout (Ctrl+K, 2026-10-27) : la FORME de recherche:partout (pont.js, recherchePartout).
  'recherche-partout.js': [
    { nom: 'résultats des quatre sortes', id: '', reponses: { 'recherche:partout': { ok: true, resultats: [
      { sorte: 'commande', id: 'o1', titre: 'SZ-100251', sous: 'Marie-Josée Lafleur · 2026-10-12', montant: 2345.45, statut: 'pending', ouvrir: 'commandes:ouvrirDetail' },
      { sorte: 'commande', id: 'o2', titre: 'SZ-100207', sous: 'Marie Tremblay · 2026-08-05', montant: 260.9, statut: 'preparing', ouvrir: 'commandes:ouvrirDetail' },
      { sorte: 'client', id: 'u1', titre: 'Marie Tremblay', sous: 'marie@example.com · 418 555-0142', ouvrir: 'clients:ouvrir' },
      { sorte: 'produit', id: 'p1', titre: 'Robe Marie-Lou', sous: 'ROB-000014 · robes', montant: 89.99, image: '', ouvrir: 'produits:ouvrir' },
      { sorte: 'facture', id: 'i1', titre: 'FAC-2026-0512', sous: 'Marie Tremblay · CMD-2026-0512', montant: 154.26, statut: 'unpaid', ouvrir: 'factures:ouvrir' },
    ] }, 'commandes:ouvrirDetail': { ok: true } } },
    { nom: 'aucun résultat', id: '', reponses: { 'recherche:partout': { ok: true, resultats: [] } } },
  ],
  // Le rappel des raccourcis (Ctrl+K maintenu, 2026-11-22) : aucune opération — la liste naît avec la page (échantillon ici).
  'raccourcis.js': [
    { nom: 'rappel des raccourcis', id: '', reponses: {} },
  ],
  'recherches.js': [
    {
      // ⚠ FORME REELLE de recherches:liste (coeur Admin._recherchesDonnees).
      nom: 'liste garnie',
      id: '',
      reponses: {
        'recherches:liste': {
          ok: true, peutModifier: true, total: 27,
          recentes: [
            { q: 'robe de bal', fois: 12, derniere: '2026-08-08' },
            { q: 'sandales dorees', fois: 9, derniere: '2026-08-06' },
            { q: 'manteau long', fois: 6, derniere: '2026-08-02' },
          ],
          etendue: '2026-01 → 2026-08',
          archive: [{ q: 'robe de bal', fois: 61 }, { q: 'manteau long', fois: 44 }],
        },
        'recherches:retirer': { ok: true, q: 'robe de bal', retiree: true },
        'recherches:vider': { ok: true, efface: 3 },
        identite: IDENTITE,
      },
    },
    {
      nom: 'aucune recherche',
      id: '',
      reponses: {
        'recherches:liste': { ok: true, peutModifier: true, total: 0, recentes: [],
          etendue: '', archive: [] },
        identite: IDENTITE,
      },
    },
    {
      nom: 'refus de droit',
      id: '',
      reponses: {
        'recherches:liste': { ok: false, motif: 'droit' },
        identite: IDENTITE,
      },
    },
  ],

  // ── RECOMMANDATIONS ────────────────────────────────────────────────────────
  /* ⚠ LE GENERATEUR EST L ONGLET QUI AVAIT DISPARU (#33). Le banc ne clique
     pas : on l atteint par l id d ouverture, sinon il resterait invisible pour
     lui exactement comme il l etait pour l utilisateur. */
  'recommandations.js': [
    { nom: 'generateur', id: 'agencement', reponses: { identite: IDENTITE,
      'reco:liste': { ok: true, peutModifier: true, regles: [], liaisons: [], retirees: [] },
      'reco:agencement': { ok: true, peutEcrire: true, style: 'casual', nbActifs: 3,
          styles: [{ v: 'casual', nom: 'Casual', icone: '👟', quoi: 'Décontracté et confortable pour le quotidien',
                     recette: 'Haut + Pantalon', categories: ['Hauts', 'Pantalons'] },
                   { v: 'elegant', nom: 'Élégant', icone: '✨', quoi: 'Raffiné et sophistiqué pour toutes occasions spéciales',
                     recette: 'Robe + Accessoires', categories: ['Robes'] }],
          categories: [{ v: 'hauts', l: 'Hauts' }, { v: 'pantalons', l: 'Pantalons' }],
          produits: [
            { id: 'p1', nom: 'Chemisier Lin', categorie: 'hauts', categorieLibelle: 'Hauts', prix: 89.95, image: '' },
            { id: 'p2', nom: 'Pantalon Droit', categorie: 'pantalons', categorieLibelle: 'Pantalons', prix: 119, image: '' }
          ] },
      'reco:agencement:publier': { ok: true, nom: 'Look d automne', pieces: 2, ou: 'les fiches produit' } } },
    { nom: 'generateur sans style', id: 'agencement', reponses: { identite: IDENTITE,
      'reco:liste': { ok: true, peutModifier: true, regles: [], liaisons: [], retirees: [] },
      'reco:agencement': Object.assign({}, { ok: true, peutEcrire: true, style: 'casual', nbActifs: 3,
          styles: [{ v: 'casual', nom: 'Casual', icone: '👟', quoi: 'Décontracté et confortable pour le quotidien',
                     recette: 'Haut + Pantalon', categories: ['Hauts', 'Pantalons'] },
                   { v: 'elegant', nom: 'Élégant', icone: '✨', quoi: 'Raffiné et sophistiqué pour toutes occasions spéciales',
                     recette: 'Robe + Accessoires', categories: ['Robes'] }],
          categories: [{ v: 'hauts', l: 'Hauts' }, { v: 'pantalons', l: 'Pantalons' }],
          produits: [
            { id: 'p1', nom: 'Chemisier Lin', categorie: 'hauts', categorieLibelle: 'Hauts', prix: 89.95, image: '' },
            { id: 'p2', nom: 'Pantalon Droit', categorie: 'pantalons', categorieLibelle: 'Pantalons', prix: 119, image: '' }
          ] }, { style: null }) } },
    {
      // ⚠ FORME REELLE de reco:liste (coeur Recommendations._recoDonnees).
      nom: 'regles garnies',
      id: '',
      reponses: {
        'reco:liste': {
          ok: true, peutModifier: true,
          types: [{ v: 'bought_together', l: 'Achetés ensemble' }, { v: 'same_category', l: 'Même catégorie' }],
          regles: [
            { id: 'r1', nom: 'Achetés ensemble', type: 'bought_together',
              typeLibelle: 'Achetés ensemble', ou: ['Fiche produit', 'Panier'], max: 4,
              active: true, pardefaut: true, premiere: true, derniere: false },
            { id: 'r2', nom: 'Même catégorie', type: 'same_category',
              typeLibelle: 'Même catégorie', ou: ['Fiche produit'], max: 6,
              active: false, pardefaut: false, premiere: false, derniere: true },
          ],
          supprimees: [{ id: 'r9', nom: 'Les plus populaires', typeLibelle: 'Les plus populaires' }],
          liaisons: [
            { id: 'p1', nom: 'Robe fleurie',
              lies: [{ id: 'p2', nom: 'Blouse en soie' }, { id: 'p3', nom: 'Ceinture cuir' }] },
          ],
          catalogue: [
            { id: 'p1', nom: 'Robe fleurie', sku: 'RB-0001' },
            { id: 'p2', nom: 'Blouse en soie', sku: 'HT-0002' },
            { id: 'p3', nom: 'Ceinture cuir', sku: 'AC-0003' },
          ],
        },
        'reco:stats': {
          ok: true,
          regles: [{ nom: 'Achetés ensemble', active: true, couverture: 12 },
                   { nom: 'Même catégorie', active: false, couverture: 34 }],
          populaires: [{ nom: 'Robe fleurie', score: 18 }, { nom: 'Blouse en soie', score: 11 }],
        },
        'reco:basculer': { ok: true, nom: 'Même catégorie', active: true },
        'reco:deplacer': { ok: true, nom: 'Achetés ensemble' },
        'reco:supprimer': { ok: true, nom: 'Même catégorie', restaurable: false },
        'reco:restaurer': { ok: true, nom: 'Les plus populaires' },
        'reco:liaisons': { ok: true, nom: 'Robe fleurie', nb: 2 },
        'reco:viderLiaisons': { ok: true, efface: 1 },
        identite: IDENTITE,
      },
    },
    {
      nom: 'aucune regle',
      id: '',
      reponses: {
        'reco:liste': { ok: true, peutModifier: true, regles: [], supprimees: [],
          liaisons: [], catalogue: [] },
        'reco:stats': { ok: true, regles: [], populaires: [] },
        identite: IDENTITE,
      },
    },
    {
      nom: 'refus de droit',
      id: '',
      reponses: {
        'reco:liste': { ok: false, motif: 'droit' },
        identite: IDENTITE,
      },
    },
  ],

  // ── FIDÉLISATION ET SONDAGES ───────────────────────────────────────────────
  /* ⚠ L EDITEUR DE SONDAGE EST CE QUI MANQUAIT (#33) : on ne pouvait CONSULTER
     que des sondages, jamais en creer un. Il s ouvre par un clic — donc par un
     id d ouverture ici. Le cas << question a choix >> est a part : c est le
     seul type qui fait apparaitre une liste d options. */
  /* ── LIQUIDATION / VENTE FINALE (3.12.0, #30) ─────────────────────────────
     ⚠ LES DEUX SURCOUCHES ONT LEUR CAS, par identifiant d'ouverture : le banc
     ne clique pas. Sans « lot » et « categories », l'ajout en lot et l'ajout par
     catégorie ne seraient jamais dessinés ici — et c'est précisément le genre
     d'angle mort qui a laissé passer les six trous de l'audit #32. */
  'liquidation.js': [
    {
      nom: 'les deux regimes garnis',
      id: '',
      reponses: {
        identite: IDENTITE,
        'liquidation:donnees': {
          ok: true, peut: { ajout: true, edition: true },
          compteurs: { liquidation: 2, finale: 1 }, recherche: '', taille: 20,
          liq: { total: 2, pages: 1, page: 0, lignes: [
            { id: 'p1', nom: 'Robe cintrée', sku: 'ROB-0001', categorie: 'Robes',
              couleur: '#C49A6C', prix: 59.99, stock: 4, regime: 'liq_no', du: '2026-08-01', au: '2026-09-15' },
            { id: 'p2', nom: 'Chemisier de soie', sku: 'HAU-0007', categorie: 'Hauts',
              couleur: '#8FA1B8', prix: 42.5, stock: 0, regime: 'liq_no', du: '', au: '' },
          ] },
          finale: { total: 1, pages: 1, page: 0, lignes: [
            { id: 'p3', nom: 'Manteau de laine', sku: 'MAN-0002', categorie: 'Manteaux',
              couleur: '#9B7BB8', prix: 149, stock: 2, regime: 'final', du: '', au: '' },
          ] },
        },
        'liquidation:retirer': { ok: true, etait: 'liquidation', nom: 'Robe cintrée' },
      },
    },
    {
      nom: 'onglet vente finale',
      id: 'final',
      reponses: {
        'liquidation:donnees': {
          ok: true, peut: { ajout: true, edition: true },
          compteurs: { liquidation: 0, finale: 1 }, recherche: '', taille: 20,
          liq: { total: 0, pages: 1, page: 0, lignes: [] },
          finale: { total: 1, pages: 1, page: 0, lignes: [
            { id: 'p3', nom: 'Manteau de laine', sku: 'MAN-0002', categorie: 'Manteaux',
              couleur: '#9B7BB8', prix: 149, stock: 2, regime: 'final', du: '', au: '' },
          ] },
        },
      },
    },
    {
      // L'etat NORMAL d'une boutique en debut de saison : aucun produit en regime.
      nom: 'aucun produit en regime',
      id: '',
      reponses: {
        'liquidation:donnees': {
          ok: true, peut: { ajout: true, edition: true },
          compteurs: { liquidation: 0, finale: 0 }, recherche: '', taille: 20,
          liq: { total: 0, pages: 1, page: 0, lignes: [] },
          finale: { total: 0, pages: 1, page: 0, lignes: [] },
        },
      },
    },
    {
      nom: 'lecture seule (ni ajout ni retrait)',
      id: '',
      reponses: {
        'liquidation:donnees': {
          ok: true, peut: { ajout: false, edition: false },
          compteurs: { liquidation: 1, finale: 0 }, recherche: '', taille: 20,
          liq: { total: 1, pages: 1, page: 0, lignes: [
            { id: 'p1', nom: 'Robe cintrée', sku: 'ROB-0001', categorie: 'Robes',
              couleur: '#C49A6C', prix: 59.99, stock: 4, regime: 'liq_no', du: '', au: '' },
          ] },
          finale: { total: 0, pages: 1, page: 0, lignes: [] },
        },
      },
    },
    {
      nom: 'surcouche ajout en lot',
      id: 'lot',
      reponses: {
        'liquidation:donnees': {
          ok: true, peut: { ajout: true, edition: true },
          compteurs: { liquidation: 1, finale: 0 }, recherche: '', taille: 20,
          liq: { total: 1, pages: 1, page: 0, lignes: [
            { id: 'p1', nom: 'Robe cintrée', sku: 'ROB-0001', categorie: 'Robes',
              couleur: '#C49A6C', prix: 59.99, stock: 4, regime: 'liq_no', du: '', au: '' },
          ] },
          finale: { total: 0, pages: 1, page: 0, lignes: [] },
        },
        'liquidation:choix': {
          ok: true, total: 3, pages: 1, page: 0, ids: ['p1', 'p2', 'p3'],
          categories: [
            { cle: 'robes', nom: 'Robes', couleur: '#C49A6C' },
            { cle: 'hauts', nom: 'Hauts', couleur: '#8FA1B8' },
          ],
          lignes: [
            { id: 'p1', nom: 'Robe cintrée', sku: 'ROB-0001', categorie: 'Robes',
              couleur: '#C49A6C', prix: 59.99, stock: 4, regime: 'liq_no', du: '', au: '' },
            { id: 'p2', nom: 'Chemisier de soie', sku: 'HAU-0007', categorie: 'Hauts',
              couleur: '#8FA1B8', prix: 42.5, stock: 6, regime: 'normal', du: '', au: '' },
            { id: 'p3', nom: 'Manteau de laine', sku: 'MAN-0002', categorie: 'Manteaux',
              couleur: '#9B7BB8', prix: 149, stock: 2, regime: 'final', du: '', au: '' },
          ],
        },
        'liquidation:lot': { ok: true, n: 3, mode: 'liq_no' },
      },
    },
    {
      nom: 'surcouche par categorie',
      id: 'categories',
      reponses: {
        'liquidation:donnees': {
          ok: true, peut: { ajout: true, edition: true },
          compteurs: { liquidation: 0, finale: 0 }, recherche: '', taille: 20,
          liq: { total: 0, pages: 1, page: 0, lignes: [] },
          finale: { total: 0, pages: 1, page: 0, lignes: [] },
        },
        'liquidation:cats': {
          ok: true, categories: [
            { cle: 'robes', nom: 'Robes', couleur: '#C49A6C', produits: 14, liq: 3, finale: 0 },
            { cle: 'hauts', nom: 'Hauts', couleur: '#8FA1B8', produits: 9, liq: 0, finale: 2 },
            { cle: 'manteaux', nom: 'Manteaux', couleur: '#9B7BB8', produits: 4, liq: 0, finale: 0 },
          ],
        },
        'liquidation:parCategorie': { ok: true, n: 23, cats: 2, mode: 'liq_no' },
      },
    },
    {
      /* ⚠ LE RESUME EST LE DERNIER ECRAN AVANT UNE ECRITURE EN LOT : c est celui
         qu il faut voir. Il ne s atteint qu au clic, d ou son identifiant
         d ouverture << lot-resume >> (periode fixe, pour que la ligne de duree
         soit dessinee elle aussi). */
      nom: 'surcouche ajout en lot — le resume (etape 2)',
      id: 'lot-resume',
      reponses: {
        'liquidation:donnees': {
          ok: true, peut: { ajout: true, edition: true },
          compteurs: { liquidation: 0, finale: 0 }, recherche: '', taille: 20,
          liq: { total: 0, pages: 1, page: 0, lignes: [] },
          finale: { total: 0, pages: 1, page: 0, lignes: [] },
        },
        'liquidation:choix': {
          ok: true, total: 2, pages: 1, page: 0, ids: ['p1', 'p2'],
          categories: [{ cle: 'robes', nom: 'Robes', couleur: '#C49A6C' }],
          lignes: [
            { id: 'p1', nom: 'Robe cintrée', sku: 'ROB-0001', categorie: 'Robes',
              couleur: '#C49A6C', prix: 59.99, stock: 4, regime: 'normal', du: '', au: '' },
            { id: 'p2', nom: 'Chemisier de soie', sku: 'HAU-0007', categorie: 'Hauts',
              couleur: '#8FA1B8', prix: 42.5, stock: 6, regime: 'normal', du: '', au: '' },
          ],
        },
        'liquidation:lot': { ok: true, n: 2, mode: 'liq_no' },
      },
    },
    {
      // Le refus : le pont dit non, la fenetre doit l EXPLIQUER, pas rester vide.
      nom: 'droit refuse',
      id: '',
      reponses: { 'liquidation:donnees': { ok: false, motif: 'droit' } },
    },
  ],

  // ── IMPORT / EXPORT DE LA BOUTIQUE (3.13.0, #30) ───────────────────────────
  /* ⚠ LE BANC NE TELEVERSE PAS DE FICHIER. La fenetre restaure son ecran depuis
     catalogio:etat (le champ `imp` pour un apercu en cours, `rapport` pour un
     import termine). C est ce qui permet d atteindre l apercu, le RESUME de
     confirmation et le rapport sans deposer de CSV — chacun par son identifiant
     d ouverture. Sans ces cas, les ecrans qui ECRIVENT resteraient invisibles au
     controle, l angle mort exact de #32. */
  'catalogio.js': (function(){
    var COLS = [
      { lbl: 'SKU', key: true, info: false, req: false, priv: false, aide: 'Retrouve le produit. Un SKU inconnu crée un nouveau produit ; laissé vide à la création, il est généré (ROB-0001…).' }, // aides recopiées de catalogio.js (_AIDE)
      { lbl: 'Nom', key: false, info: false, req: true, priv: false, aide: 'Nom affiché en boutique.' },
      { lbl: 'Prix régulier', key: false, info: false, req: true, priv: false, aide: 'Prix régulier, supérieur à 0.' },
      { lbl: 'Coût d’acquisition', key: false, info: false, req: true, priv: true, aide: 'Coût réel d’acquisition. Obligatoire à la création.' },
      { lbl: 'Stock total', key: false, info: true, req: false, priv: false, aide: 'Somme des variantes. Passe par la feuille Inventaire pour être modifiée.' },
    ];
    var IMP = { feuille: 'catalogue', fichier: 'fournisseur-automne.csv', sep: ';', total: 4,
      ignorees: ['Notes internes'], nbPhotos: 2, compte: { creation: 1, maj: 2, inchange: 1, erreur: 0 } };
    var LIGNES = { ok: true, page: 0, pages: 1, total: 4, feuille: 'catalogue', lignes: [
      { n: 2, sku: 'ROB-0001', nom: 'Robe cintrée', etat: 'maj', err: '', taille: '', couleur: '',
        diffs: [{ lbl: 'Prix régulier', de: '69,00 $', vers: '59,00 $' }] },
      { n: 3, sku: '', nom: 'Blouse ivoire', etat: 'creation', err: '', taille: '', couleur: '',
        diffs: [{ lbl: 'Nom', de: '—', vers: 'Blouse ivoire' }, { lbl: 'Prix régulier', de: '—', vers: '45,00 $' }] },
      { n: 4, sku: 'HAU-0007', nom: 'Chemisier de soie', etat: 'inchange', err: '', taille: '', couleur: '', diffs: [] },
      { n: 5, sku: 'MAN-0002', nom: 'Manteau', etat: 'erreur', err: 'Catégorie inconnue : « Vestes ».', taille: '', couleur: '', diffs: [] },
    ] };
    var RAP = { crees: 1, majs: 2, photos: 2, histEchecs: 0,
      photosEchecs: [{ n: 3, sku: '', src: 'https://exemple.test/blouse.jpg', msg: 'introuvable (404)' }],
      conflits: [{ n: 2, sku: 'ROB-0001', nom: 'Robe cintrée', champs: ['Prix régulier'], actuel: '55,00 $' }],
      echecs: [{ n: 6, sku: 'PAN-0003', nom: 'Pantalon', msg: 'réseau' }],
      notifs: [{ pid: 'p9', nom: 'Jupe plissée', count: 3 }] };
    var etat = function(extra){
      var base = { ok: true, peut: { vue: true, edit: true, ajout: true }, coutsCharges: true,
        nbProduits: 128, nbVariantes: 512, colonnes: COLS, imp: null, rapport: null, busy: false };
      for (var k in (extra || {})) base[k] = extra[k];
      return base;
    };
    return [
      /* ⚠ `exige` sur le bouton du DOSSIER (2026-08-20). Les trois sorties de
         fichier de cette fenetre s ecrivent maintenant dans Documents\SANDRIZA         Exports, et non plus dans le panneau invisible de la fenetre principale.
         Le bouton qui ouvre ce dossier est la seule chose qui repond a << ou est
         parti mon fichier ? >> : s il disparait, plus rien ne casse, et la
         fenetre redevient muette exactement comme avant. */
      /* (2026-11-22, sa demande) Le dossier ne s'affiche plus dans cette fenêtre : il se règle dans Configuration › Système
         › Dossier des exports, et le message de fin d'export dit où le fichier est parti. */
      { nom: 'onglet exporter (catalogue)', id: '',
        reponses: { identite: IDENTITE, 'catalogio:etat': etat({}) } },
      { nom: 'choix du fichier a importer', id: 'import',
        reponses: { identite: IDENTITE, 'catalogio:etat': etat({}) } },
      { nom: 'apercu d un import catalogue', id: 'apercu',
        reponses: { identite: IDENTITE, 'catalogio:etat': etat({ imp: IMP }), 'catalogio:lignes': LIGNES } },
      { nom: 'resume avant d appliquer', id: 'confirmer',
        /* ⚠ CE SCÉNARIO OUVRE UNE SURCOUCHE, DONC TOUT LE FOND EST ESTOMPÉ ET
           EXEMPTÉ : le relevé de contraste n’y juge qu’une poignée de textes. Si la
           surcouche cessait de s’ouvrir, le rendu resterait maigre — et VERT. C’est
           exactement « un écran non regardé qui se lit comme un écran propre ». */
        exige: ['Appliquer l’import'],
        reponses: { identite: IDENTITE, 'catalogio:etat': etat({ imp: IMP }), 'catalogio:lignes': LIGNES,
          'catalogio:appliquer': { ok: true, rapport: RAP } } }, // forme de _appliquerCoeur (catalogio.js)
      { nom: 'rapport d un import termine', id: 'rapport',
        reponses: { identite: IDENTITE, 'catalogio:etat': etat({ rapport: RAP }),
          'catalogio:avis': { ok: true, sent: 3, rapport: RAP } } },
      { nom: 'refus de droit', id: '', reponses: { 'catalogio:etat': { ok: false, motif: 'droit' } } },
    ];
  })(),

  // ── ATTRIBUTS PRODUITS (3.14.0, #30) — le plus gros écran ──────────────────
  /* ⚠ La fenêtre rend chaque onglet depuis `invmeta:donnees`. Chaque onglet a
     son id d'ouverture (colors, categories, reachat…) ; les lignes d'AJOUT aussi
     (attr-nouveau, cat-nouvelle), car le banc ne clique pas. */
  'invmeta.js': (function(){
    var donnees = {
      ok: true, peut: { vue: true, edit: true, ajout: true, supprime: true },
      sizes: [{ nom: 'XS', used: 3 }, { nom: 'S', used: 5 }, { nom: 'M', used: 5 }, { nom: 'OS', used: 0 }],
      genres: [{ key: 'femme', label: 'Femme', labelEN: 'Women', used: 8 }, { key: 'unisexe', label: 'Unisexe', labelEN: 'Unisex', used: 0 }],
      ageGroups: [{ key: 'adulte', label: 'Adulte', labelEN: 'Adult', used: 8 }],
      styles: [{ key: 'boheme', label: 'Bohème', labelEN: 'Boho', used: 2 }],
      labels: [{ key: 'coup-de-coeur', label: 'Coup de cœur', labelEN: 'Favorite', color: '#c0392b', textColor: '#fff', used: 1 }],
      custom: [{ nom: 'corail rosé', hex: '#ff8b7a', gradient: false, used: 2 }],
      builtin: [{ nom: 'noir', hex: '#1a1a1a', used: 6 }, { nom: 'blanc', hex: '#ffffff', used: 4 }, { nom: 'rouge', hex: '#c0392b', used: 0 }],
      codes: [{ nom: 'noir', hex: '#1a1a1a', code: 'NO', hasCode: true }, { nom: 'corail rosé', hex: '#ff8b7a', code: 'CR', hasCode: false }],
      conflits: [{ code: 'BL', noms: ['bleu', 'blanc'] }],
      suggestions: [{ nom: 'rouge', code: 'RO' }],
      colOrder: ['add', 'codes', 'custom', 'builtin'], colCollapsed: {},
      categories: [
        { id: 'ic_robes', catKey: 'robes', name: 'Robes', nameEN: 'Dresses', code: 'ROB', color: '#C49A6C', aiOn: true, simpleOn: false, used: 7 },
        { id: 'ic_hauts', catKey: 'hauts', name: 'Hauts & Blouses', nameEN: 'Tops', code: 'HAU', color: '#8FA1B8', aiOn: false, simpleOn: true, used: 3 },
      ],
      reachat: { lowStockDefault: 3, buyMax: 10, regles: 4, exceptions: 2 },
    };
    var groupes = { ok: true, groupes: [
        { id: 'vetements', nom: 'Vêtements', sections: ['robes', 'hauts'], tailles: [{ nom: 'XS', used: 3 }, { nom: 'S', used: 5 }, { nom: 'M', used: 5 }, { nom: 'TU', used: 0 }] },
        { id: 'accessoires', nom: 'Accessoires', sections: [], tailles: [{ nom: 'TU', used: 0 }] }],
      sections: [{ cle: 'robes', nom: 'Robes', produits: 7 }, { cle: 'hauts', nom: 'Hauts & Blouses', produits: 3 }, { cle: 'accessoires', nom: 'Accessoires', produits: 1 }],
      sans: [{ nom: 'OS', used: 0 }], series: [{ cle: 'lettres', nom: 'Lettres', tailles: ['S', 'M'] }, { cle: 'unique', nom: 'Taille unique', tailles: ['TU'] }] };
    var mk = function(id){ return { nom: 'onglet ' + (id || 'tailles'), id: id, reponses: { identite: IDENTITE, 'invmeta:donnees': donnees, 'invmeta:groupes': groupes } }; };
    return [
      mk(''), mk('genres'), mk('colors'), mk('labels'), mk('categories'), mk('reachat'),
      { nom: 'ligne d ajout attribut', id: 'attr-nouveau', reponses: { identite: IDENTITE, 'invmeta:donnees': donnees } },
      { nom: 'ligne d ajout categorie', id: 'cat-nouvelle', reponses: { identite: IDENTITE, 'invmeta:donnees': donnees } },
      { nom: 'lecture seule', id: '', reponses: { identite: IDENTITE,
        'invmeta:donnees': Object.assign({}, donnees, { peut: { vue: true, edit: false, ajout: false, supprime: false } }), 'invmeta:groupes': groupes } },
      { nom: 'refus de droit', id: '', reponses: { 'invmeta:donnees': { ok: false, motif: 'droit' } } },
    ];
  })(),

  // ── INFOLETTRE : Tableau de bord / Config / Offre (3.15.0, #30) ────────────
  /* ⚠ La fenêtre n'appelle QUE l'op de l'onglet courant au chargement — chaque
     cas fournit donc l'op correspondante. Les 4 autres onglets ont leur fenêtre. */
  'newsletter.js': (function(){
    var CTRLS = { orderConfirmation: true, shipping: true, delivery: false, welcomeOffer: true,
      giftCard: true, chatOffline: true, passwordReset: true, chains: true, supportTicket: true };
    var dash = { ok: true, peut: { vue: true, edit: true }, hasKey: true,
      active: 128, unsub: 12, sentCamps: 6, draftCamps: 2, totalSent: 940, failedSent: 3,
      activeChains: 2, pendingSteps: 4,
      recents: [
        { name: 'Campagne Automne 2026 — nouvelle collection (copie)', sentAt: '2026-08-10', sent: 120, failed: 1, status: 'sent' },
        { name: 'Soldes — brouillon', sentAt: '', sent: 0, failed: 0, status: 'draft' },
      ],
      sources: [{ label: 'Pied de page', count: 90, pct: 64 }, { label: 'Commande', count: 38, pct: 27 }, { label: 'Admin', count: 12, pct: 9 }] };
    var cfg = { ok: true, peut: { vue: true, edit: true },
      cfg: { apiKey: 're_test_abc123', hasKey: true, fromEmail: 'infolettre@sandriza.ca', fromName: 'SANDRIZA',
        replyTo: 'service@sandriza.ca', companyName: 'SANDRIZA', companyAddress: '123 rue Principale, Québec',
        websiteUrl: 'https://sandriza.ca', fromEmailTransactional: '', fromNameTransactional: '', testMode: false, testEmail: 'test@sandriza.ca' },
      controls: CTRLS };
    var offer = { ok: true, peut: { vue: true, edit: true },
      cfg: { enabled: true, title: 'OBTENEZ\n10% DE RABAIS!', subtitle: 'Inscrivez-vous à notre infolettre et recevez votre rabais de bienvenue.',
        cta: "JE M'INSCRIS", legal: 'En vous inscrivant, vous acceptez de recevoir nos communications.', imageUrl: '', discountValue: 10 },
      done: false, stats: { total: 40, used: 12, active: 25 } };
    return [
      { nom: 'tableau de bord', id: '', reponses: { identite: IDENTITE, 'newsletter:dash': dash } },
      { nom: 'tableau de bord sans clé', id: '', reponses: { identite: IDENTITE,
        'newsletter:dash': Object.assign({}, dash, { hasKey: false }) } },
      { nom: 'configuration Resend', id: 'config', reponses: { identite: IDENTITE, 'newsletter:cfgDonnees': cfg } },
      { nom: 'configuration en lecture seule', id: 'config', reponses: { identite: IDENTITE,
        'newsletter:cfgDonnees': Object.assign({}, cfg, { peut: { vue: true, edit: false }, cfg: Object.assign({}, cfg.cfg, { apiKey: '', hasKey: true }) }) } },
      { nom: 'offre de bienvenue', id: 'offer', reponses: { identite: IDENTITE, 'newsletter:offerDonnees': offer } },
      { nom: 'aperçu du popup d offre', id: 'apercu', reponses: { identite: IDENTITE, 'newsletter:offerDonnees': offer } },
      { nom: 'refus de droit', id: '', reponses: { 'newsletter:dash': { ok: false, motif: 'droit' } } },
    ];
  })(),

  // ── PUBLICITÉ CIBLÉE & ANALYTIQUE (3.16.0, #30) — le DERNIER écran ──────────
  /* ⚠ Chaque onglet appelle SON op au chargement. « camp-nouvelle » enchaîne
     analytics:campaigns puis analytics:campForm (le formulaire ne clique pas). */
  'publicite.js': (function(){
    var PEUT = { vue: true, edit: true };
    var overview = { ok: true, peut: PEUT, totalRev: 18420.5, orderCount: 96, promoRev: 6210.25, pctPromo: 34,
      activeCustomers: 58, totalCustomers: 140, avgOrder: 191.88,
      loy: { responseRate: 42, totalResponses: 21, totalInvites: 50, avgRating: 4.3 },
      monthly: [{ label: 'mars', rev: 2100, promoRev: 600 }, { label: 'avr', rev: 3200, promoRev: 900 },
        { label: 'mai', rev: 2800, promoRev: 1100 }, { label: 'juin', rev: 3600, promoRev: 1200 },
        { label: 'juil', rev: 3100, promoRev: 800 }, { label: 'août', rev: 3620, promoRev: 1610 }],
      topProds: [{ name: 'Robe cintrée', qty: 22, rev: 1319 }, { name: 'Chemisier de soie', qty: 14, rev: 595 }],
      recent: [{ num: 'CMD-0002-22010', client: 'Bobby Brousseau', date: '2026-08-07', promo: 'Offre -30,00 $', total: 302.96, status: 'confirmed' },
        { num: 'CMD-0002-22009', client: 'Marie Tremblay', date: '2026-08-06', promo: '', total: 129.99, status: 'shipped' }] };
    var segMeta = [{ key: 'prospect', label: 'Prospect', desc: 'Inscrits sans achat' },
      { key: 'nouveau', label: 'Nouveau', desc: '1 commande' }, { key: 'regulier', label: 'Régulier', desc: '2 à 4 commandes' },
      { key: 'vip', label: 'VIP', desc: '5+ cmd ou 500 $+' }, { key: 'inactif', label: 'Inactif', desc: 'Aucun achat depuis 90j' }];
    var segments = { ok: true, peut: PEUT, filtre: 'all', total: 140, promoCnt: 38,
      segCounts: { prospect: 60, nouveau: 40, regulier: 22, vip: 10, inactif: 8 }, segMeta: segMeta,
      filteredTotal: 140, avecCourriel: 120,
      clients: [{ nom: 'Bobby Brousseau', email: 'bobby@example.com', segment: 'vip', segLabel: 'VIP', orderCount: 6, totalSpent: 812.4, lastO: '2026-08-07', daysSince: 7, isPromo: true },
        { nom: 'Marie Tremblay', email: 'marie@example.com', segment: 'regulier', segLabel: 'Régulier', orderCount: 3, totalSpent: 289.5, lastO: '2026-08-06', daysSince: 8, isPromo: false }] };
    var promos = { ok: true, peut: PEUT,
      perfs: [{ id: 'p1', name: 'Soldes automne', type: 'discount', badge: '-20%', scope: 'Toute boutique', period: '2026-08-01 → 2026-09-15', orders: 30, revenue: 4200, savings: 840, active: true },
        { id: 'c1', name: 'BIENVENUE10', type: 'coupon', badge: '10%', scope: 'Code: BIENVENUE10', period: '— → —', orders: 12, revenue: 1300, savings: 130, active: false }],
      totaux: { count: 2, active: 1, promoOrders: 42, promoConvRate: 34, totalPromoRev: 5500, totalSavings: 970 } };
    var social = { ok: true, peut: PEUT, base: 'https://www.sandriza.com/',
      posts: [{ date: '2026-08-05', networks: 'facebook, instagram', content: 'Nouvelle collection automne 🍂', orders48h: 4, revenue48h: 512 }],
      recs: [{ icon: '⚠️', txt: '8 clients inactifs depuis 90j+. Une offre de réactivation pourrait les relancer.', seg: 'inactif' },
        { icon: '⭐', txt: '10 VIP — offre exclusive ou accès avant-première pour les fidéliser.' /* recopié de analytics.js */, seg: 'vip' }] };
    var campaigns = { ok: true, peut: PEUT,
      camps: [{ id: 'camp_0001', name: 'Promo été VIP', promoLabel: 'Soldes automne (-20%)', segLabel: 'VIP', audienceCount: 10, channels: 'facebook, instagram', date: '2026-08-01', status: 'sent' },
        { id: 'camp_0002', name: 'Relance inactifs', promoLabel: '', segLabel: 'Inactif', audienceCount: 8, channels: 'newsletter', date: '2026-08-10', status: 'draft' }] };
    var campForm = { ok: true, peut: PEUT, seg0: 'all', audienceCount: 120,
      promos: [{ id: 'p1', label: 'Soldes automne — -20%' }] };
    var satisfaction = { ok: true, peut: PEUT, rated: 18, rate: 83, satisfied: 15, unsatisfied: 3, total: 26,
      comments: [{ score: true, comment: 'Service rapide, merci !', name: 'Marie', date: '7 août' },
        { score: false, comment: 'Attente un peu longue.', name: 'Paul', date: '5 août' }] };
    return [
      { nom: 'vue d ensemble', id: '', reponses: { identite: IDENTITE, 'analytics:overview': overview } },
      { nom: 'segments clients', id: 'segments', reponses: { identite: IDENTITE, 'analytics:segments': segments } },
      { nom: 'performance promotions', id: 'promos', reponses: { identite: IDENTITE, 'analytics:promos': promos } },
      { nom: 'attribution sociale + UTM', id: 'social', reponses: { identite: IDENTITE, 'analytics:social': social } },
      { nom: 'campagnes', id: 'campaigns', reponses: { identite: IDENTITE, 'analytics:campaigns': campaigns } },
      { nom: 'nouvelle campagne (formulaire)', id: 'camp-nouvelle',
        reponses: { identite: IDENTITE, 'analytics:campaigns': campaigns, 'analytics:campForm': campForm, 'analytics:audience': { ok: true, count: 120 } } },
      { nom: 'satisfaction chat', id: 'satisfaction', reponses: { identite: IDENTITE, 'analytics:satisfaction': satisfaction } },
      { nom: 'refus de droit', id: '', reponses: { 'analytics:overview': { ok: false, motif: 'droit' } } },
    ];
  })(),

  /* ⚠⚠ LE PREMIER CAS OUVRE UNE BOITE MODALE, ET IL A ETE LE SEUL PENDANT DES
     MOIS. Consequence mesuree le 2026-09-24 : la VUE LISTE de cet ecran n etait
     dessinee par personne, et `banc-zones-mortes` ne pouvait lire que le voile.
     C est de la qu est venu le << fidelisation 121 px >> du 2026-09-19 — un
     chiffre qui ne decrivait pas la mise en page mais la boite de dialogue
     posee par-dessus, et qui a ensuite fonde une tache (#151) sur le MAUVAIS
     ECRAN. → feedback_le_voile_fausse_la_mesure
     ➡ Un jeu de reponses dont TOUS les cas ouvrent une modale laisse l ecran
     lui-meme hors de portee. Celui-ci en a donc un qui n en ouvre pas. */
  'fidelisation.js': [
    { nom: 'liste garnie — les trois onglets ont de quoi dessiner', id: '',
      reponses: { identite: IDENTITE,
        'fidelisation:liste': { ok: true, peutModifier: true,
          courrielNotification: 'info@exemple.ca',
          tuiles: { invitations: 42, reponses: 17, taux: 40, note: 4.3, nbNotes: 17,
            codes: 12, codesUtilises: 5 },
          /* ⚠⚠ QUATORZE LIGNES, ET CE N EST PAS DE LA DECORATION. Avec DEUX
             lignes, `banc-zones-mortes` lisait 314 px de vide APRES que la
             pleine hauteur eut ete posee et VERIFIEE correcte (carte 317..730,
             liste defilante, bande basse 13 px) : le trou n etait pas la mise
             en page, c etait la LISTE A MOITIE VIDE du jeu d epreuve. Le banc
             mesure ce qui est PEINT — il ne distingue pas une mise en page
             morte d un jeu trop court.
             ➡ Un jeu d epreuve doit pouvoir PORTER la reponse qu on lui
             demande. Une liste qu on veut voir remplir la fenetre a besoin
             d assez de lignes pour la remplir. */
          sondages: (function () {
            var noms = ['Satisfaction après livraison', 'Première commande',
              'Retour en boutique', 'Après un échange', 'Essayage en cabine',
              'Livraison express', 'Ramassage en magasin', 'Programme fidélité',
              'Nouvelle collection', 'Service en caisse', 'Site web',
              'Infolettre', 'Cadeau emballé', 'Retour sans frais'];
            return noms.map(function (n, i) {
              return { id: 'sd_' + (i + 1), nom: n,
                declencheur: (i % 2) ? 'Confirmation commande' : 'Livraison',
                nbQuestions: 2 + (i % 4), invitations: 30 - i, reponses: 12 - (i % 9),
                taux: 40 - i, recompense: (i % 3) ? '' : 'MERCI10', actif: !(i % 4) };
            });
          })(),
          recompensesTotal: 2,
          recompenses: [
            { code: 'MERCI10-4F2A', sondage: 'Satisfaction après livraison',
              commande: 'CMD-0002-22010', date: '2026-09-12', utilise: true },
            { code: 'MERCI10-9B71', sondage: 'Satisfaction après livraison',
              commande: '', date: '2026-09-18', utilise: false },
          ],
          invitationsTotal: 2,
          invitations: [
            { id: 'iv_1', date: '2026-09-18', sondage: 'Satisfaction après livraison',
              courriel: 'josee@exemple.ca', declencheur: 'Livraison', repondu: true },
            { id: 'iv_2', date: '2026-09-19', sondage: 'Première commande',
              courriel: '', declencheur: 'Confirmation commande', repondu: false },
          ] },
      } },
    /* L onglet AMBASSADRICES (2026-10-07) : forme reelle de fidelisation:amb:donnees
       (coeur Ambassadrices._donnees). Une ambassadrice avec du du, une sans compte, une
       candidature nouvelle — et le bouton de versement refuse (boutique pas lancee). */
    { nom: 'onglet Ambassadrices — bilan, sans compte, avant le lancement', id: 'ambassadrices',
      reponses: { identite: IDENTITE,
        'fidelisation:liste': { ok: true, peutModifier: true, courrielNotification: '',
          tuiles: { invitations: 0, reponses: 0, taux: 0, note: null, nbNotes: 0, codes: 0, codesUtilises: 0 },
          sondages: [], recompenses: [], invitations: [] },
        'fidelisation:amb:donnees': { ok: true, peutModifier: true, lance: false, peutVerser: true,
          cfg: { actif: true, titre: 'Programme Ambassadrices', titreEN: 'Ambassador Programme',
            texte: 'Devenez ambassadrice.', texteEN: 'Become an ambassador.', rabaisClientPct: 15,
            recompense: { type: 'credit', valeur: 10 }, delaiJours: 30 },
          ambassadrices: [
            { id: 'amb_1', nom: 'Sophie Tremblay', courriel: 'sophie@exemple.ca', userId: 'usr_1', reseaux: 'instagram.com/sophie',
              code: 'SOPHIE15', actif: true, notes: '', createdAt: '2026-09-01',
              versements: [{ at: '2026-09-30T12:00:00Z', type: 'credit', commandes: 2, montant: 13.5, points: 0 }],
              bilan: { commandes: 5, ventes: 512.4, du: 21.25, duPoints: 0, attente: 8.5, attentePoints: 0, verse: 13.5, versePoints: 0, nbDues: 2,
                detail: [{ commande: 'CMD-0002-22135', date: '2026-08-20', etat: 'due', motif: '', base: 85, montant: 8.5, points: 0, disponibleLe: '2026-09-25' },
                         { commande: 'CMD-0002-22190', date: '2026-09-28', etat: 'attente', motif: 'delai', base: 85, montant: 8.5, points: 0, disponibleLe: '2026-11-02' }] } },
            { id: 'amb_2', nom: 'Julie Roy', courriel: 'julie@exemple.ca', userId: '', reseaux: 'tiktok.com/@julie',
              code: 'JULIE', actif: false, notes: 'En pause', createdAt: '2026-09-10', versements: [],
              bilan: { commandes: 0, ventes: 0, du: 0, duPoints: 0, attente: 0, attentePoints: 0, verse: 0, versePoints: 0, nbDues: 0, detail: [] } },
          ],
          demandesTotal: 1,
          demandes: [{ id: 'ambd_1', nom: 'Ana Gagnon', courriel: 'ana@exemple.ca', reseaux: 'instagram.com/ana',
            message: 'J adore vos robes.', lang: 'fr', statut: 'nouvelle', createdAt: '2026-10-06T14:00:00Z' }] },
      } },
    /* L onglet PARRAINAGE (2026-10-07) : forme reelle de fidelisation:par:donnees (coeur
       Parrainage._donnees). Une amie due, une en attente, une exclue (adresse de la marraine),
       un code emis sans commande — et le versement refuse (boutique pas lancee). */
    { nom: 'onglet Parrainage — amies invitees, avant le lancement', id: 'parrainage',
      reponses: { identite: IDENTITE,
        'fidelisation:liste': { ok: true, peutModifier: true, courrielNotification: '',
          tuiles: { invitations: 0, reponses: 0, taux: 0, note: null, nbNotes: 0, codes: 0, codesUtilises: 0 },
          sondages: [], recompenses: [], invitations: [] },
        'fidelisation:par:donnees': { ok: true, peutModifier: true, lance: false, peutVerser: true,
          cfg: { actif: true, montantAmie: 10, montantMarraine: 10, minimumCommande: 50, delaiJours: 30 },
          totaux: { invitees: 4, commandes: 3, attente: 10, du: 10, verse: 0, nbDues: 1 }, lignesTotal: 4,
          lignes: [
            { coupon: 'AMIE-3F9A21', emisLe: '2026-08-20', marraineId: 'usr_1', marraine: 'Sophie Tremblay', marraineCourriel: 'sophie@exemple.ca',
              amie: 'julie@exemple.ca', commande: 'CMD-0002-22135', commandeId: 'o1', date: '2026-08-21', etat: 'due', motif: '', montant: 10, disponibleLe: '2026-09-25', versee: null },
            { coupon: 'AMIE-77C0B4', emisLe: '2026-09-28', marraineId: 'usr_1', marraine: 'Sophie Tremblay', marraineCourriel: 'sophie@exemple.ca',
              amie: 'ana@exemple.ca', commande: 'CMD-0002-22190', commandeId: 'o2', date: '2026-09-28', etat: 'attente', motif: 'delai', montant: 10, disponibleLe: '2026-11-02', versee: null },
            { coupon: 'AMIE-0A11D2', emisLe: '2026-09-30', marraineId: 'usr_2', marraine: 'Julie Roy', marraineCourriel: 'julie.roy@exemple.ca',
              amie: 'marc@exemple.ca', commande: 'CMD-0002-22201', commandeId: 'o3', date: '2026-09-30', etat: 'exclue', motif: 'meme_adresse', montant: 0, disponibleLe: '', versee: null },
            { coupon: 'AMIE-5E61AA', emisLe: '2026-10-06', marraineId: 'usr_1', marraine: 'Sophie Tremblay', marraineCourriel: 'sophie@exemple.ca',
              amie: 'lea@exemple.ca', commande: '', commandeId: '', date: '', etat: 'emis', motif: '', montant: 0, disponibleLe: '', versee: null },
          ] },
      } },
    /* L onglet PALIERS (2026-10-07) : forme reelle de fidelisation:pal:donnees (coeur Paliers._donnees). */
    { nom: 'onglet Paliers — grille et produits en acces anticipe', id: 'paliers',
      reponses: { identite: IDENTITE,
        'fidelisation:liste': { ok: true, peutModifier: true, courrielNotification: '',
          tuiles: { invitations: 0, reponses: 0, taux: 0, note: null, nbNotes: 0, codes: 0, codesUtilises: 0 },
          sondages: [], recompenses: [], invitations: [] },
        'fidelisation:pal:donnees': { ok: true, peutModifier: true,
          cfg: { actif: true, paliers: [
            { nom: 'Initiée', nomEN: 'Insider', seuil: 0, avantages: { livraisonGratuite: false, accesAnticipe: false, bonusPointsPct: 0 } },
            { nom: 'Privilège', nomEN: 'Privilege', seuil: 500, avantages: { livraisonGratuite: true, accesAnticipe: true, bonusPointsPct: 10 } } ] },
          anticipes: [{ id: 'p1', nom: 'Robe portefeuille en lin', publieLe: '2026-11-01', actif: true, enCours: true }] },
      } },
    /* L onglet ACCES ANTICIPE (2026-10-10) : la carte sortie de l onglet Paliers ; memes donnees.
       Un produit reserve (automatique) et un ouvert a tous (date choisie). */
    { nom: 'onglet Acces anticipe — reglage auto et produits', id: 'anticipe',
      reponses: { identite: IDENTITE,
        'fidelisation:liste': { ok: true, peutModifier: true, courrielNotification: '',
          tuiles: { invitations: 0, reponses: 0, taux: 0, note: null, nbNotes: 0, codes: 0, codesUtilises: 0 },
          sondages: [], recompenses: [], invitations: [] },
        'fidelisation:pal:donnees': { ok: true, peutModifier: true,
          cfg: { actif: true, anticipeAuto: true, anticipeHeures: 48, paliers: [
            { nom: 'Initiée', nomEN: 'Insider', seuil: 0, avantages: { livraisonGratuite: false, accesAnticipe: false, bonusPointsPct: 0 } },
            { nom: 'Privilège', nomEN: 'Privilege', seuil: 500, avantages: { livraisonGratuite: true, accesAnticipe: true, bonusPointsPct: 10 } } ] },
          anticipes: [{ id: 'p1', nom: 'Robe portefeuille en lin', publieLe: '2026-11-01', actif: true, enCours: true, auto: true },
                      { id: 'p2', nom: 'Chemise Walla', publieLe: '2026-10-08', actif: true, enCours: false, auto: false }] },
      } },
    { nom: 'editeur de sondage', id: 'sondage-nouveau', reponses: { identite: IDENTITE,
      'fidelisation:liste': { ok: true, peutModifier: true, courrielNotification: '',
        tuiles: { invitations: 0, reponses: 0, taux: 0, note: null, nbNotes: 0, codes: 0, codesUtilises: 0 },
        sondages: [], recompenses: [], invitations: [] },
      'fidelisation:sondage:form': { ok: true, peutEcrire: true,
          declencheurs: [{ v: 'confirmed', l: 'Confirmation commande' }, { v: 'delivered', l: 'Livraison' }],
          typesQuestion: [{ v: 'rating', l: 'Note sur 5' }, { v: 'text', l: 'Reponse libre' },
                          { v: 'choice', l: 'Choix dans une liste' }],
          typesRecompense: [{ v: 'percent', l: 'Pourcentage' }, { v: 'fixed', l: 'Montant fixe' }],
          sondage: null },
      'fidelisation:sondage:ecrire': { ok: true, id: 'surv1', nom: 'Satisfaction', nouveau: true, questions: 2 } } },
    { nom: 'editeur d un sondage existant', id: 'sondage-nouveau', reponses: { identite: IDENTITE,
      'fidelisation:liste': { ok: true, peutModifier: true, courrielNotification: '',
        tuiles: { invitations: 0, reponses: 0, taux: 0, note: null, nbNotes: 0, codes: 0, codesUtilises: 0 },
        sondages: [], recompenses: [], invitations: [] },
      'fidelisation:sondage:form': Object.assign({}, { ok: true, peutEcrire: true,
          declencheurs: [{ v: 'confirmed', l: 'Confirmation commande' }, { v: 'delivered', l: 'Livraison' }],
          typesQuestion: [{ v: 'rating', l: 'Note sur 5' }, { v: 'text', l: 'Reponse libre' },
                          { v: 'choice', l: 'Choix dans une liste' }],
          typesRecompense: [{ v: 'percent', l: 'Pourcentage' }, { v: 'fixed', l: 'Montant fixe' }],
          sondage: null }, {
        sondage: { id: 'surv1', nom: 'Satisfaction apres livraison', declencheur: 'delivered',
          intro: 'Merci pour votre achat !', actif: true,
          questions: [
            { id: 'q1', type: 'rating', libelle: 'Votre satisfaction ?', obligatoire: true, options: [] },
            { id: 'q2', type: 'choice', libelle: 'Comment nous avez-vous connus ?', obligatoire: false,
              options: ['Instagram', 'Bouche a oreille'] }
          ],
          recompense: { active: true, type: 'percent', valeur: 10, jours: 30, message: 'Merci !' } } }) } },
    {
      // ⚠ FORME REELLE de fidelisation:liste (coeur Loyalty._fidelisationDonnees).
      nom: 'sondages garnis',
      id: '',
      reponses: {
        'fidelisation:liste': {
          ok: true, peutModifier: true, courrielNotification: 'sondages@example.com',
          tuiles: { invitations: 40, reponses: 12, taux: 30, note: 4.3, nbNotes: 11,
            codes: 12, codesUtilises: 5 },
          sondages: [
            { id: 's1', nom: 'Satisfaction après livraison', declencheur: 'Livraison (statut livré)',
              nbQuestions: 3, invitations: 30, reponses: 10, taux: 33,
              recompense: '10 % · 30 j', actif: true },
            { id: 's2', nom: 'Accueil en boutique', declencheur: 'Confirmation commande',
              nbQuestions: 2, invitations: 10, reponses: 2, taux: 20, recompense: '', actif: false },
          ],
          recompenses: [
            { code: 'MERCI-A1B2', sondage: 'Satisfaction après livraison', commande: 'CMD-2026-0512',
              date: '2026-08-07', utilise: true },
          ],
          invitations: [
            { id: 'i1', sondage: 'Satisfaction après livraison', courriel: 'marie@example.com',
              declencheur: 'Livraison (statut livré)', lien: 'https://…', date: '2026-08-06', repondu: true },
            { id: 'i2', sondage: 'Accueil en boutique', courriel: 'julie@example.com',
              declencheur: 'Confirmation commande', lien: 'https://…', date: '2026-08-05', repondu: false },
          ],
        },
        'fidelisation:sondage': {
          ok: true,
          sondage: { id: 's1', nom: 'Satisfaction après livraison',
            declencheur: 'Livraison (statut livré)', actif: true, nbReponses: 10,
            questions: [
              { texte: 'Comment jugez-vous la rapidité de livraison ?', genre: 'rating',
                nbReponses: 10, moyenne: 4.4, textes: [] },
              { texte: 'Un commentaire ?', genre: 'text', nbReponses: 3, moyenne: null,
                textes: ['Très bel emballage.', 'Livraison rapide, merci !'] },
            ] },
        },
        'fidelisation:supprimerSondage': { ok: true, nom: 'Accueil en boutique', reponsesPerdues: 2 },
        'fidelisation:supprimerInvite': { ok: true, courriel: 'julie@example.com' },
        'fidelisation:viderInvites': { ok: true, efface: 40 },
        'fidelisation:notification': { ok: true, courriel: 'sondages@example.com' },
        identite: IDENTITE,
      },
    },
    {
      nom: 'aucun sondage',
      id: '',
      reponses: {
        'fidelisation:liste': {
          ok: true, peutModifier: true, courrielNotification: '',
          tuiles: { invitations: 0, reponses: 0, taux: 0, note: null, nbNotes: 0, codes: 0, codesUtilises: 0 },
          sondages: [], recompenses: [], invitations: [],
        },
        identite: IDENTITE,
      },
    },
    {
      nom: 'refus de droit',
      id: '',
      reponses: {
        'fidelisation:liste': { ok: false, motif: 'droit' },
        identite: IDENTITE,
      },
    },
  ],

  // ── RÉSEAUX SOCIAUX ────────────────────────────────────────────────────────
  /* ⚠ L ONGLET DES PATRONS EST CELUI QUI AVAIT DISPARU (#33) : on l atteint par
     l ID D OUVERTURE, le banc ne cliquant pas. Deux cas — la liste, et
     l editeur ouvert — parce qu ils ne traversent pas le meme code. */
  'sociaux.js': [
    { nom: 'patrons', id: 'patrons', reponses: { identite: IDENTITE,
      'sociaux:liste': { ok: true, peutModifier: true, tuiles: { enAttente: 0, publiees: 0, echouees: 0, ignorees: 0 },
        reseauxActifs: [], file: [], historique: [] },
      'patrons:liste': { ok: true, peutEcrire: true,
          declencheurs: [{ v: 'new_product', l: '🆕 Nouveau produit ajouté' }, { v: 'manual', l: '✋ Publication manuelle' }], // social.js (TRIGGERS, VARIABLES)
          reseaux: [{ v: 'facebook', l: 'Facebook', icone: 'f' }, { v: 'instagram', l: 'Instagram', icone: 'i' }],
          variables: [{ v: '{{product.name}}', l: 'Nom du produit' }, { v: '{{hashtags}}', l: 'Hashtags' }],
          patrons: [
            { id: 'new-prod', nom: 'Nouveau produit', gabarit: 'Nouveaute : {{product.name}}',
              declencheur: 'new_product', declencheurLibelle: '🆕 Nouveau produit ajouté',
              reseaux: ['facebook', 'instagram'], motsCles: ['mode', 'quebec'], image: true,
              actif: true, defaut: true },
            { id: 'pat-maison', nom: 'Annonce maison', gabarit: 'Passez nous voir !',
              declencheur: 'manual', declencheurLibelle: '✋ Publication manuelle',
              reseaux: [], motsCles: [], image: false, actif: false, defaut: false }
          ] },
      'patrons:basculer': { ok: true, peutEcrire: true,
          declencheurs: [{ v: 'new_product', l: '🆕 Nouveau produit ajouté' }, { v: 'manual', l: '✋ Publication manuelle' }], // social.js (TRIGGERS, VARIABLES)
          reseaux: [{ v: 'facebook', l: 'Facebook', icone: 'f' }, { v: 'instagram', l: 'Instagram', icone: 'i' }],
          variables: [{ v: '{{product.name}}', l: 'Nom du produit' }, { v: '{{hashtags}}', l: 'Hashtags' }],
          patrons: [
            { id: 'new-prod', nom: 'Nouveau produit', gabarit: 'Nouveaute : {{product.name}}',
              declencheur: 'new_product', declencheurLibelle: '🆕 Nouveau produit ajouté',
              reseaux: ['facebook', 'instagram'], motsCles: ['mode', 'quebec'], image: true,
              actif: true, defaut: true },
            { id: 'pat-maison', nom: 'Annonce maison', gabarit: 'Passez nous voir !',
              declencheur: 'manual', declencheurLibelle: '✋ Publication manuelle',
              reseaux: [], motsCles: [], image: false, actif: false, defaut: false }
          ] },
      'patrons:supprimer': { ok: true, peutEcrire: true,
          declencheurs: [{ v: 'new_product', l: '🆕 Nouveau produit ajouté' }, { v: 'manual', l: '✋ Publication manuelle' }], // social.js (TRIGGERS, VARIABLES)
          reseaux: [{ v: 'facebook', l: 'Facebook', icone: 'f' }, { v: 'instagram', l: 'Instagram', icone: 'i' }],
          variables: [{ v: '{{product.name}}', l: 'Nom du produit' }, { v: '{{hashtags}}', l: 'Hashtags' }],
          patrons: [
            { id: 'new-prod', nom: 'Nouveau produit', gabarit: 'Nouveaute : {{product.name}}',
              declencheur: 'new_product', declencheurLibelle: '🆕 Nouveau produit ajouté',
              reseaux: ['facebook', 'instagram'], motsCles: ['mode', 'quebec'], image: true,
              actif: true, defaut: true },
            { id: 'pat-maison', nom: 'Annonce maison', gabarit: 'Passez nous voir !',
              declencheur: 'manual', declencheurLibelle: '✋ Publication manuelle',
              reseaux: [], motsCles: [], image: false, actif: false, defaut: false }
          ] },
      'patrons:ecrire': { ok: true, peutEcrire: true,
          declencheurs: [{ v: 'new_product', l: '🆕 Nouveau produit ajouté' }, { v: 'manual', l: '✋ Publication manuelle' }], // social.js (TRIGGERS, VARIABLES)
          reseaux: [{ v: 'facebook', l: 'Facebook', icone: 'f' }, { v: 'instagram', l: 'Instagram', icone: 'i' }],
          variables: [{ v: '{{product.name}}', l: 'Nom du produit' }, { v: '{{hashtags}}', l: 'Hashtags' }],
          patrons: [
            { id: 'new-prod', nom: 'Nouveau produit', gabarit: 'Nouveaute : {{product.name}}',
              declencheur: 'new_product', declencheurLibelle: '🆕 Nouveau produit ajouté',
              reseaux: ['facebook', 'instagram'], motsCles: ['mode', 'quebec'], image: true,
              actif: true, defaut: true },
            { id: 'pat-maison', nom: 'Annonce maison', gabarit: 'Passez nous voir !',
              declencheur: 'manual', declencheurLibelle: '✋ Publication manuelle',
              reseaux: [], motsCles: [], image: false, actif: false, defaut: false }
          ] },
      'patrons:apercu': { ok: true, nom: 'Nouveau produit', texte: 'Nouveaute : Robe Aurore',
        produit: 'Robe Aurore', reseaux: ['Facebook', 'Instagram'] } } },
    { nom: 'patrons en lecture seule', id: 'patrons', reponses: { identite: IDENTITE,
      'sociaux:liste': { ok: true, peutModifier: false, tuiles: { enAttente: 0, publiees: 0, echouees: 0, ignorees: 0 },
        reseauxActifs: [], file: [], historique: [] },
      'patrons:liste': Object.assign({}, { ok: true, peutEcrire: true,
          declencheurs: [{ v: 'new_product', l: '🆕 Nouveau produit ajouté' }, { v: 'manual', l: '✋ Publication manuelle' }], // social.js (TRIGGERS, VARIABLES)
          reseaux: [{ v: 'facebook', l: 'Facebook', icone: 'f' }, { v: 'instagram', l: 'Instagram', icone: 'i' }],
          variables: [{ v: '{{product.name}}', l: 'Nom du produit' }, { v: '{{hashtags}}', l: 'Hashtags' }],
          patrons: [
            { id: 'new-prod', nom: 'Nouveau produit', gabarit: 'Nouveaute : {{product.name}}',
              declencheur: 'new_product', declencheurLibelle: '🆕 Nouveau produit ajouté',
              reseaux: ['facebook', 'instagram'], motsCles: ['mode', 'quebec'], image: true,
              actif: true, defaut: true },
            { id: 'pat-maison', nom: 'Annonce maison', gabarit: 'Passez nous voir !',
              declencheur: 'manual', declencheurLibelle: '✋ Publication manuelle',
              reseaux: [], motsCles: [], image: false, actif: false, defaut: false }
          ] }, { peutEcrire: false }) } },
    /* ══ LES PUBLICATIONS SOCIALES (#115, 2026-09-14) ═════════════════════════
       ⚠ LA TABLE DES RESEAUX EST LA FORME EXACTE que rend le coeur : format,
       bornes, et le droit de poser un lien. La fenetre s en sert pour dessiner
       l apercu au bon rapport et pour ses compteurs — un harnais qui la
       simplifierait validerait un ecran qui ne verra jamais ces donnees-la.
       ⚠ TROIS CAS, ET LE TROISIEME EST CELUI QUI COMPTE. L onglet se dessine
       avant d avoir sa cle, avec sa cle, et une fois REDIGE — c est le dernier
       qui remplit les champs, pose l apercu et active le bouton d export. Un
       banc qui ne verrait que la carte vide validerait un onglet dont la moitie
       du code ne s execute jamais. */
    { nom: 'epingle sans cle', id: 'epingle', reponses: { identite: IDENTITE,
      'sociaux:liste': { ok: true, peutModifier: true, tuiles: { enAttente: 0, publiees: 0, echouees: 0, ignorees: 0 },
        reseauxActifs: [], file: [], historique: [] },
      'nl:iaEtat': { ok: true, clePosee: false, budget: {}, modeles: [] },
      'nl:epingleDonnees': { ok: true, peutModifier: true, siteUrl: 'https://www.sandriza.com/',
        entreprise: 'SANDRIZA', reseaux: RESEAUX_PUB,
        produits: [{ id: 'p1', nom: 'Manteau Aurore', categorie: 'manteaux', prix: 249,
          photo: 'https://r2.example/p1.webp', lien: 'https://www.sandriza.com/#product?id=p1' }] } } },
    /* ⚠ SANS CLE RESEND, L ENVOI EST REFUSE AVANT LE CLIC — le champ et le
       bouton sont inertes et un avis le dit. C est la seule branche ou l ecran
       montre ce refus-la : sans ce cas, elle ne se dessinerait dans aucun banc. */
    { nom: 'epingle sans resend', id: 'epingle', reponses: { identite: IDENTITE,
      'sociaux:liste': { ok: true, peutModifier: true, tuiles: { enAttente: 0, publiees: 0, echouees: 0, ignorees: 0 },
        reseauxActifs: [], file: [], historique: [] },
      'nl:iaEtat': { ok: true, clePosee: true, budget: { plafond: 25, depense: 3.4 }, modeles: [] },
      'nl:epingleDonnees': { ok: true, peutModifier: true, siteUrl: 'https://www.sandriza.com/',
        entreprise: 'SANDRIZA', reseaux: RESEAUX_PUB,
        courrielDefaut: '', resendPret: false,
        produits: [{ id: 'p1', nom: 'Manteau Aurore', categorie: 'manteaux', prix: 249,
          photo: 'https://r2.example/p1.webp', lien: 'https://www.sandriza.com/#product?id=p1' }] } } },
    { nom: 'epingle vierge', id: 'epingle', reponses: { identite: IDENTITE,
      'sociaux:liste': { ok: true, peutModifier: true, tuiles: { enAttente: 0, publiees: 0, echouees: 0, ignorees: 0 },
        reseauxActifs: [], file: [], historique: [] },
      'nl:iaEtat': { ok: true, clePosee: true, budget: { plafond: 25, depense: 3.4 },
        modeles: ['claude-sonnet-5'] },
      'nl:epingleDonnees': { ok: true, peutModifier: true, siteUrl: 'https://www.sandriza.com/',
        entreprise: 'SANDRIZA', reseaux: RESEAUX_PUB,
        produits: [
          { id: 'p1', nom: 'Manteau Aurore', categorie: 'manteaux', prix: 249,
            photo: 'https://r2.example/p1.webp', lien: 'https://www.sandriza.com/#product?id=p1' },
          { id: 'p2', nom: 'Robe Solstice', categorie: 'robes', prix: 189,
            photo: '', lien: 'https://www.sandriza.com/#product?id=p2' }] },
      'nl:epingleRendu': { ok: true, largeur: 1000, hauteur: 1500, photoPosee: false,
        image: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==' } } },
    { nom: 'epingle redigee', id: 'epingle', reponses: { identite: IDENTITE,
      'sociaux:liste': { ok: true, peutModifier: true, tuiles: { enAttente: 0, publiees: 0, echouees: 0, ignorees: 0 },
        reseauxActifs: [], file: [], historique: [] },
      'nl:iaEtat': { ok: true, clePosee: true, budget: { plafond: 25, depense: 3.4 },
        modeles: ['claude-sonnet-5'] },
      'nl:epingleDonnees': { ok: true, peutModifier: true, siteUrl: 'https://www.sandriza.com/',
        entreprise: 'SANDRIZA', reseaux: RESEAUX_PUB,
        courrielDefaut: 'brigitte@sandriza.com', resendPret: true,
        /* (2026-11-22, lot 1) Le carrousel d'une catégorie (3 manteaux) et les mots-clics proposés. */
        categories: ['manteaux', 'robes'],
        motsClesSaison: ['automne', 'modeautomne', 'layering', 'vendredifou', 'modefeminine', 'achatlocal'],
        motsClesHist: ['manteaudelaine', 'modequebecoise'],
        moments: { d_apres_ventes: true, commandes: 84, moments: [
          { quand: '2026-11-24T19:00', jour: 2, heure: 19, poids: 9 },
          { quand: '2026-11-26T20:00', jour: 4, heure: 20, poids: 7 },
          { quand: '2026-11-29T10:00', jour: 0, heure: 10, poids: 6 }] },
        produits: [{ id: 'p1', nom: 'Manteau Aurore', categorie: 'manteaux', prix: 249,
          photo: 'https://r2.example/p1.webp', lien: 'https://www.sandriza.com/#product?id=p1' },
          { id: 'p3', nom: 'Manteau Boréal', categorie: 'manteaux', prix: 289,
            photo: '', lien: 'https://www.sandriza.com/#product?id=p3' },
          { id: 'p4', nom: 'Caban Marine', categorie: 'manteaux', prix: 219,
            photo: '', lien: 'https://www.sandriza.com/#product?id=p4' },
          { id: 'p2', nom: 'Robe Solstice', categorie: 'robes', prix: 189,
            photo: '', lien: 'https://www.sandriza.com/#product?id=p2' }] },
      'nl:publicationCourriel': { ok: true, id: 'em_1', destinataires: 1, images: 4 },
      'nl:epingleNoter': { ok: true, notes: 3 },
      'sociaux:recyclage': { ok: true, items: [
        { sorte: 'retour', id: 'sq-r1', produitId: 'p2', produit: 'Robe Solstice', texte: 'La robe de toutes les fêtes.', motsCles: ['robe', 'fetes'], reseaux: ['facebook'] },
        { sorte: 'succes', id: 'sq-r2', produitId: 'p3', produit: 'Manteau Boréal', texte: 'Le manteau qui affronte janvier.', motsCles: ['manteau'], reseaux: ['pinterest'], clics: 42, ventes: 3 }] },
      'sociaux:liens': { ok: true, liens: [{ code: 'Ab3kZ9q', court: 'https://www.sandriza.com/s.php?c=Ab3kZ9q', url: 'https://www.sandriza.com/#product?id=p1', reseau: 'pinterest', variante: 'A' }] },
      'sociaux:planifier': { ok: true, id: 'sq-x1', quand: '2026-11-25T00:00:00.000Z', retenue: false },
      // (lot 3) Mise en scène IA et vidéo courte.
      'sociaux:miseEnScene': { ok: true, cout: 0.04, image: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==' },
      'sociaux:videoEtat': { ok: true, etat: 'prete', url: 'https://r2.example/videos/p1/v.mp4', erreur: '', rapatriable: false, position: null, depuis: 0, prix: 0.42 },
      'sociaux:videoLancer': { ok: true, etat: 'en_cours' },
      'sociaux:videoDonnees': { ok: true, donnees: 'data:video/mp4;base64,AAAA' },
      'nl:iaEpingle': { ok: true, titre: 'Le manteau de laine qui traverse l automne',
        description: 'Un manteau de laine coupe droite, col montant, pense pour les matins frais '
          + 'de septembre a novembre. Se porte sur une robe comme sur un jean.',
        altTexte: 'Un manteau de laine beige porte ouvert sur une robe sombre.',
        motsCles: ['manteau de laine', 'mode automne quebec', 'manteau beige femme'],
        /* ⚠ QUATRE DIAPOS, PAS UNE. Le harnais doit exercer la bande, ses
           boutons et son compteur : un cas a une seule diapo validerait un
           ecran dont la moitie ne se dessine jamais. */
        diapos: [
          { sur: 'Nouveaute', gros: 'La laine qui tient l automne', sous: 'Coupe droite, col montant' },
          { sur: 'La matiere', gros: 'Laine vierge, doublure satin', sous: 'Chaud sans etre lourd' },
          { sur: 'Le porter', gros: 'Sur une robe comme sur un jean', sous: 'Du bureau au samedi' },
          { sur: '', gros: 'A voir en boutique', sous: 'Lien dans la bio' }
        ],
        variantes: ['La laine qui tient l automne', 'Le manteau des matins frais'],
        cout: 0.014, budget: { plafond: 25, depense: 3.414 }, modele: 'claude-sonnet-5', ms: 4200 },
      'nl:epingleRendu': { ok: true, largeur: 1000, hauteur: 1500, photoPosee: true,
        image: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==' } } },
    /* (2026-11-22, lot 2) L'onglet PERFORMANCES : les liens suivis, un A/B départagé, les mots-clics qui rapportent. */
    { nom: 'performances', id: 'perf', reponses: { identite: IDENTITE,
      'sociaux:liste': { ok: true, peutModifier: true, tuiles: { enAttente: 0, publiees: 3, echouees: 0, ignorees: 0 },
        reseauxActifs: [], file: [], historique: [] },
      'sociaux:stats': { ok: true, totaux: { clics: 214, ventes: 6, revenu: 1189.4 },
        motsCles: [{ mot: 'manteaudelaine', clics: 120, ventes: 4, n: 2 }, { mot: 'modeautomne', clics: 64, ventes: 1, n: 2 }],
        liens: [
          { code: 'Ab3kZ9q', reseau: 'pinterest', variante: 'A', pub: 'p1', titre: 'Le manteau de laine qui traverse l automne (A)', clics: 120, ventes: 4, revenu: 996, cree: '2026-11-02T14:00:00Z', ab: 'gagne' },
          { code: 'Ab3kZ9r', reseau: 'pinterest', variante: 'B', pub: 'p1', titre: 'Le manteau de laine qui traverse l automne (B)', clics: 58, ventes: 1, revenu: 189, cree: '2026-11-04T14:00:00Z', ab: 'perd' },
          { code: 'Cd7mP2x', reseau: 'facebook', variante: '', pub: 'p2', titre: 'La robe de toutes les fêtes', clics: 36, ventes: 1, revenu: 4.4, cree: '2026-11-10T19:00:00Z' }] } } },
    {
      // ⚠ FORME REELLE de sociaux:liste (coeur Social._sociauxDonnees).
      /* ⚠⚠ L ONGLET EST NOMME DEPUIS LE 2026-09-14, ET C EST UNE COUVERTURE
         QU ON A FAILLI PERDRE EN SILENCE. Ce cas avait `id: ''` : il exercait la
         FILE parce que la file etait le defaut. Le jour ou << Publication IA >>
         est devenue l onglet de depart, ce meme cas s est mis a dessiner l ecran
         de publication — et plus aucun cas ne peignait la file. Rien n aurait
         echoue : le banc serait reste vert sur un ecran qu il ne regarde plus.
         ➡ Un cas qui depend d un DEFAUT ne mesure pas ce qu il croit. */
      nom: 'file et historique',
      id: 'file',
      reponses: {
        'sociaux:liste': {
          ok: true, peutModifier: true,
          reseauxActifs: [{ cle: 'facebook', nom: 'Facebook', icone: '📘' },
                          { cle: 'instagram', nom: 'Instagram', icone: '📸' }],
          tuiles: { enAttente: 1, publiees: 2, echouees: 1, ignorees: 0 },
          file: [
            { id: 'q1', patron: 'Nouvelle promotion', contenu: 'Jusqu’à 20 % sur les robes !',
              image: true, reseaux: [{ cle: 'facebook', nom: 'Facebook', icone: '📘' }],
              statut: 'pending', creee: '2026-08-08 10:00', partie: '', resultats: [] },
            { id: 'q4', patron: 'Le manteau des matins frais', contenu: 'Un manteau de laine coupe droite, pensé pour les matins frais.',
              image: true, reseaux: [{ cle: 'pinterest', nom: 'Pinterest', icone: '📌' }],
              statut: 'pending', creee: '2026-11-22 10:00', partie: '', resultats: [],
              prevue: '2026-11-25T00:00:00.000Z', lienCode: 'Ab3kZ9q' },
            { id: 'q5', patron: 'Robe Solstice', contenu: 'La robe de toutes les fêtes.',
              image: true, reseaux: [{ cle: 'facebook', nom: 'Facebook', icone: '📘' }],
              statut: 'held', creee: '2026-11-20 10:00', partie: '', resultats: [],
              prevue: '2026-11-24T15:00:00.000Z', retenue: true, motifRetenue: 'rupture' },
          ],
          historique: [
            { id: 'q2', patron: 'Nouveau produit', contenu: 'Découvrez la blouse en soie.',
              image: false,
              reseaux: [{ cle: 'facebook', nom: 'Facebook', icone: '📘' },
                        { cle: 'instagram', nom: 'Instagram', icone: '📸' }],
              statut: 'partial', creee: '2026-08-05 09:00', partie: '2026-08-05 09:02',
              resultats: [{ reseau: 'Facebook', ok: true, detail: '' },
                          { reseau: 'Instagram', ok: false, detail: 'jeton expiré' }] },
            { id: 'q3', patron: 'Nouvelle promotion', contenu: 'Livraison gratuite ce week-end.',
              image: false, reseaux: [{ cle: 'facebook', nom: 'Facebook', icone: '📘' }],
              statut: 'published', creee: '2026-08-01 08:00', partie: '2026-08-01 08:01',
              resultats: [{ reseau: 'Facebook', ok: true, detail: '' }] },
          ],
        },
        'sociaux:publier': { ok: true, statut: 'partial', complet: false, patron: 'Nouvelle promotion',
          resultats: [{ reseau: 'Facebook', ok: true, detail: '' },
                      { reseau: 'Instagram', ok: false, detail: 'jeton expiré' }] },
        'sociaux:publierTout': { ok: true, tentees: 1, completes: 0, partielles: 1, echecs: 0 },
        'sociaux:ignorer': { ok: true, patron: 'Nouvelle promotion' },
        'sociaux:viderHistorique': { ok: true, efface: 2 },
        'sociaux:retenir': { ok: true },
        identite: IDENTITE,
      },
    },
    {
      nom: 'rien a publier',
      id: '',
      reponses: {
        'sociaux:liste': {
          ok: true, peutModifier: true, reseauxActifs: [],
          tuiles: { enAttente: 0, publiees: 0, echouees: 0, ignorees: 0 },
          file: [], historique: [],
        },
        identite: IDENTITE,
      },
    },
    {
      nom: 'refus de droit',
      id: '',
      reponses: {
        'sociaux:liste': { ok: false, motif: 'droit' },
        identite: IDENTITE,
      },
    },
  ],

  // ── CHAT EN LIGNE ──────────────────────────────────────────────────────────
  'chat.js': [
    {
      // ⚠ FORME REELLE de chat:liste (coeur LiveChat._chatDonnees).
      nom: 'file garnie',
      id: '',
      reponses: {
        'chat:liste': {
          ok: true, peutModifier: true, enAttente: 1, horsLigne: 1,
          satisfaction: { total: 3, rated: 2, satisfied: 1, unsatisfied: 1, rate: 50,
            comments: [{ name: 'Marie', score: false, comment: 'Réponse un peu lente.' }] },
          conversations: [
            { id: 's1', nom: 'Marie Tremblay', courriel: 'marie@example.com', telephone: '',
              statut: 'pending', statutLibelle: 'En attente', horsLigne: false,
              nbMessages: 3, date: '7 août 14:22' },
            { id: 's2', nom: 'Visiteur', courriel: '', telephone: '(418) 555-0199',
              statut: 'closed', statutLibelle: 'Fermé', horsLigne: true, // livechat.js (_STATUS)
              nbMessages: 5, date: '5 août 09:10' },
          ],
        },
        'chat:lire': {
          ok: true,
          conversation: { id: 's1', nom: 'Marie Tremblay', courriel: 'marie@example.com',
            telephone: '', contactVoulu: 'email', statut: 'pending', statutLibelle: 'En attente', horsLigne: false,
            ouverte: '2026-08-07 14:22',
            messages: [
              { texte: 'Bonjour, avez-vous la robe en taille M ?', qui: 'visitor', heure: '14:22' },
              { texte: 'Un instant, je vérifie.', qui: 'agent', heure: '14:25' },
              { texte: 'Merci !', qui: 'visitor', heure: '14:26' },
            ] },
        },
        'chat:repondre': { ok: true, nom: 'Marie Tremblay' },
        'chat:statut': { ok: true, statut: 'closed', nom: 'Marie Tremblay' },
        'chat:supprimer': { ok: true, nom: 'Marie Tremblay' },
        identite: IDENTITE,
      },
    },
    {
      nom: 'aucune conversation',
      id: '',
      reponses: {
        'chat:liste': {
          ok: true, peutModifier: true, enAttente: 0, horsLigne: 0,
          satisfaction: { total: 0, rated: 0, satisfied: 0, unsatisfied: 0, rate: null, comments: [] },
          conversations: [],
        },
        identite: IDENTITE,
      },
    },
    {
      nom: 'refus de droit',
      id: '',
      reponses: {
        'chat:liste': { ok: false, motif: 'droit' },
        identite: IDENTITE,
      },
    },
  ],

  // ── OFFRES ET ANNONCES ─────────────────────────────────────────────────────
  'promotions.js': [
    {
      // ⚠ FORME REELLE de offres:liste (coeur Promo._offresDonnees).
      nom: 'offres garnies',
      id: '',
      reponses: {
        'offres:liste': {
          ok: true, peutModifier: true,
          categories: [{ cle: 'robes', libelle: 'Robes' }, { cle: 'hauts', libelle: 'Hauts & Blouses' }],
          // ⚠ Six produits, dont des noms sur deux mots : sa capture du 2026-10-04
          // montrait la liste de choix cassée, invisible avec deux lignes courtes.
          catalogue: [
            { id: 'p1', nom: 'Robe fleurie', sku: 'RB-0001', categorie: 'robes' },
            { id: 'p2', nom: 'Blouse en soie', sku: 'HT-0002', categorie: 'hauts' },
            { id: 'p3', nom: 'Robe ZENXAS', sku: 'ROB-000001', categorie: 'robes' },
            { id: 'p4', nom: 'Pentalon Yaolin', sku: 'PAN-000001', categorie: 'pantalons' },
            { id: 'p5', nom: 'Chemise Walla', sku: 'HAU-000001', categorie: 'hauts' },
            { id: 'p6', nom: 'T-shirt St-Viateur Bagel', sku: 'TSH-000001', categorie: 'hauts' },
          ],
          offres: [
            { id: 'd1', nom: 'Solde du printemps', rabais: '20 % de rabais', portee: 'Robes', // promo.js (_discountLabel)
              genre: 'percent', valeur: 20, bogoAchat: 0, bogoGratuit: 0, paliers: [],
              parClient: false, appliqueA: 'category', categoriesChoisies: ['robes'],
              produitsChoisis: [], bandeau: 'Jusqu’à 20 % sur les robes', bandeauEN: '',
              bandeauFond: '#1a1a2e', bandeauTexte: '#ffffff', bandeauCta: 'Voir',
              bandeauCtaEN: '', bandeauUrl: '#shop', priorite: 5,
              debut: '2026-03-01', fin: '2026-06-30', actif: true, enCours: true },
            { id: 'd2', nom: '2 pour 1 accessoires', rabais: '3 pour 2', portee: 'Tous les produits',
              genre: 'bogo', valeur: 0, bogoAchat: 3, bogoGratuit: 1, paliers: [],
              parClient: true, appliqueA: 'products', categoriesChoisies: [], produitsChoisis: ['p3'],
              bandeau: '', bandeauEN: '', bandeauFond: '#1a1a2e', bandeauTexte: '#ffffff',
              bandeauCta: '', bandeauCtaEN: '', bandeauUrl: '#shop', priorite: 5,
              debut: '', fin: '', actif: false, enCours: false },
          ],
        },
        'offres:enregistrer': { ok: true, id: 'd1', nom: 'Solde du printemps', creation: false },
        'promos:basculer': { ok: true, actif: false, nom: 'Solde du printemps' },
        'promos:supprimer': { ok: true, nom: 'Solde du printemps' },
        identite: IDENTITE,
      },
    },
    {
      // ⚠ FORME REELLE de annonces:liste (coeur Promo._annoncesDonnees).
      nom: 'annonces garnies',
      id: '',
      reponses: {
        // ⚠ La fenetre s ouvre sur l onglet Offres : sans cette reponse, le
        // scenario ne dessinait qu une erreur << sans_jeu >> (vu le 2026-10-04).
        'offres:liste': { ok: true, peutModifier: true, categories: [], catalogue: [], offres: [] },
        'annonces:liste': {
          ok: true, peutModifier: true, intervalle: 6,
          categories: [{ cle: 'robes', libelle: 'Robes' }],
          catalogue: [{ id: 'p1', nom: 'Robe fleurie', sku: 'RB-0001', categorie: 'robes' }],
          annonces: [
            { id: 'a1', nom: 'Livraison gratuite', genre: 'announcement',
              message: 'Livraison gratuite dès 100 $', messageEN: '', fond: '#1a1a2e',
              texte: '#ffffff', cta: 'Magasiner', ctaEN: '', url: '#shop',
              badge: '', badgeEN: '', badgeCouleur: 'accent', appliqueA: 'all',
              categoriesChoisies: [], produitsChoisis: [], expireAuto: false, expireJours: 7,
              priorite: 5, debut: '', fin: '', actif: true, enCours: true },
            { id: 'a2', nom: 'Badge nouveauté', genre: 'badge',
              message: '', messageEN: '', fond: '#1a1a2e', texte: '#ffffff',
              cta: '', ctaEN: '', url: '#shop', badge: 'Nouveauté', badgeEN: 'New',
              badgeCouleur: 'success', appliqueA: 'category', categoriesChoisies: ['robes'],
              produitsChoisis: [], expireAuto: true, expireJours: 14,
              priorite: 3, debut: '', fin: '', actif: true, enCours: true },
          ],
        },
        'annonces:enregistrer': { ok: true, id: 'a1', nom: 'Livraison gratuite', creation: false },
        'promos:bandeau': { ok: true, intervalle: 8 },
        identite: IDENTITE,
      },
    },
    {
      nom: 'refus de droit',
      id: '',
      reponses: {
        'offres:liste': { ok: false, motif: 'droit' },
        identite: IDENTITE,
      },
    },
  ],

  // ── COUPONS ────────────────────────────────────────────────────────────────
  'coupons.js': [
    {
      // ⚠ FORME REELLE de coupons:liste (coeur Promo._couponsDonnees).
      nom: 'coupons garnis',
      id: '',
      reponses: {
        'coupons:liste': {
          ok: true, peutModifier: true,
          coupons: [
            { id: 'c1', code: 'PRINTEMPS20', nom: 'Promo printemps', type: 'percent',
              valeur: 20, reduction: '20 %', minimum: 75, cumulSolde: false,
              parClient: true, utilise: 12, maximum: 100,
              debut: '2026-03-01', fin: '2026-06-30', actif: true, enCours: true,
              // (2026-12-03, F5) ce que le code a rapporté, et sa campagne
              commandes: 12, ventes: 1486.4, rabais: 297.28, campagne: 'Printemps 2026' },
            { id: 'c2', code: 'LIVRAISON', nom: '', type: 'freeshipping',
              valeur: 0, reduction: 'Livraison gratuite', minimum: 0, cumulSolde: true,
              parClient: false, utilise: 3, maximum: 0,
              debut: '', fin: '', actif: false, enCours: false, commandes: 0, ventes: 0, rabais: 0, campagne: '' },
          ],
        },
        'coupons:enregistrer': { ok: true, id: 'c1', code: 'PRINTEMPS20', creation: false },
        'coupons:basculer': { ok: true, actif: false, code: 'PRINTEMPS20' },
        'coupons:supprimer': { ok: true, code: 'PRINTEMPS20' },
        identite: IDENTITE,
      },
    },
    {
      nom: 'aucun coupon',
      id: '',
      reponses: {
        'coupons:liste': { ok: true, peutModifier: true, coupons: [] },
        identite: IDENTITE,
      },
    },
    {
      // Lecture seule : aucun bouton de geste ne doit paraitre.
      nom: 'consultation seulement',
      id: '',
      reponses: {
        'coupons:liste': {
          ok: true, peutModifier: false,
          coupons: [
            { id: 'c1', code: 'PRINTEMPS20', nom: 'Promo printemps', type: 'percent',
              valeur: 20, reduction: '20 %', minimum: 75, cumulSolde: false,
              parClient: true, utilise: 12, maximum: 100,
              debut: '2026-03-01', fin: '2026-06-30', actif: true, enCours: true },
          ],
        },
        identite: IDENTITE,
      },
    },
    {
      nom: 'refus de droit',
      id: '',
      reponses: {
        'coupons:liste': { ok: false, motif: 'droit' },
        identite: IDENTITE,
      },
    },
  ],

  // ── CARTES-CADEAUX ─────────────────────────────────────────────────────────
  'cartescadeaux.js': [
    {
      // ⚠ FORME REELLE de cartescadeaux:liste (coeur Promo._gcDonnees).
      nom: 'cartes garnies',
      id: '',
      reponses: {
        'cartescadeaux:liste': {
          ok: true, peutModifier: true,
          recompense: { enabled: true, type: 'percent', value: 10, expiryDays: 30 },
          tuiles: { actives: 2, total: 3, enCirculation: 125.50, emis: 250.00, utilisees: 1 },
          cartes: [
            { id: 'g1', code: 'SZ-A1B2-C3D4', destinataire: 'Marie Tremblay',
              courriel: 'marie@example.com', initial: 100, solde: 75.50,
              expediteur: 'SANDRIZA', date: '2026-07-12', statut: 'active',
              statutLibelle: 'Active', courrielEnvoye: true },
            { id: 'g2', code: 'SZ-E5F6-G7H8', destinataire: 'Julie Gagnon',
              courriel: 'julie@example.com', initial: 50, solde: 50,
              expediteur: 'Anne Roy', date: '2026-08-01', statut: 'pending',
              statutLibelle: 'Activation requise', courrielEnvoye: false },
            { id: 'g3', code: 'SZ-I9J0-K1L2', destinataire: 'Anne Roy',
              courriel: 'anne@example.com', initial: 100, solde: 0,
              expediteur: 'SANDRIZA', date: '2026-05-20', statut: 'used',
              statutLibelle: 'Utilisée', courrielEnvoye: true },
          ],
        },
        'cartescadeaux:lire': {
          ok: true,
          carte: { id: 'g1', code: 'SZ-A1B2-C3D4', destinataire: 'Marie Tremblay',
            courriel: 'marie@example.com', expediteur: 'SANDRIZA',
            courrielExpediteur: '', message: 'Bonne fête !', note: '',
            initial: 100, solde: 75.50, statut: 'active', date: '2026-07-12',
            transactions: [
              { date: '2026-08-01', commande: 'CMD-2026-0498', montant: 24.50, soldeApres: 75.50 },
            ] },
        },
        'cartescadeaux:creer': { ok: true, code: 'SZ-M3N4-O5P6', id: 'g4' },
        'cartescadeaux:activer': { ok: true, code: 'SZ-E5F6-G7H8' },
        'cartescadeaux:recompense': { ok: true },
        identite: IDENTITE,
      },
    },
    {
      nom: 'aucune carte',
      id: '',
      reponses: {
        'cartescadeaux:liste': {
          ok: true, peutModifier: false,
          recompense: { enabled: false, type: 'percent', value: 10, expiryDays: 30 },
          tuiles: { actives: 0, total: 0, enCirculation: 0, emis: 0, utilisees: 0 },
          cartes: [],
        },
        identite: IDENTITE,
      },
    },
    {
      nom: 'refus de droit',
      id: '',
      reponses: {
        'cartescadeaux:liste': { ok: false, motif: 'droit' },
        identite: IDENTITE,
      },
    },
  ],

  // ── ÉTAT DE COMPTE ─────────────────────────────────────────────────────────
  'etatcompte.js': [
    {
      // ⚠ FORME REELLE de etat:lire (coeur Billing._statementCorps) : `html`
      // est le DOCUMENT deja construit par le site, pose tel quel.
      nom: 'client avec solde',
      id: 'u1',
      reponses: {
        'etat:lire': {
          ok: true,
          nom: 'Marie Tremblay', courriel: 'marie@example.com',
          solde: 154.26, facture: 243.38, paye: 89.12,
          html: '<div class="statement-doc"><h1>ÉTAT DE COMPTE</h1>'
            + '<table><thead><tr><th>Facture</th><th>Statut</th></tr></thead>'
            + '<tbody><tr><td>FAC-2026-0512</td><td>✓ Payée</td></tr></tbody></table></div>',
        },
        'etat:imprimer': { ok: true },
        'etat:courriel': { ok: true, adresse: 'marie@example.com' },
        identite: IDENTITE,
      },
    },
    {
      // Sans adresse au dossier : le bouton d envoi reste eteint et le dit.
      nom: 'sans adresse courriel',
      id: 'u2',
      reponses: {
        'etat:lire': {
          ok: true, nom: 'Client Comptoir', courriel: '',
          solde: 0, facture: 45.00, paye: 45.00,
          html: '<div class="statement-doc"><h1>ÉTAT DE COMPTE</h1></div>',
        },
        identite: IDENTITE,
      },
    },
    {
      nom: 'client introuvable',
      id: 'zz',
      reponses: {
        'etat:lire': { ok: false, motif: 'introuvable' },
        identite: IDENTITE,
      },
    },
  ],

  // ── PAIEMENTS SQUARE ───────────────────────────────────────────────────────
  'paiements.js': [
    {
      // ⚠ FORME REELLE de paiements:lire (coeur Payments._paiementsDonnees).
      nom: 'annee chargee (bac a sable)',
      id: '',
      reponses: {
        'paiements:lire': {
          ok: true, annee: 2026, annees: [2026, 2025],
          connecte: true, mode: 'sandbox', bacASable: true, peutModifier: true,
          masquees: 3, charge: true,
          tuiles: { nb: 2, brut: 244.38, frais: 7.42, fraisRecuperes: 1.10,
            fraisNets: 6.32, rembourse: 25.00, nbRemboursements: 1, net: 213.06 },
          paiements: [
            { ref: 'A1B2C3D4E5F6', date: '7 août 2026', moyen: 'VISA ···4242',
              brut: 154.26, frais: 4.77, net: 149.49 },
            { ref: 'F6E5D4C3B2A1', date: '2 août 2026', moyen: 'MASTERCARD ···5100',
              brut: 90.12, frais: 2.65, net: 87.47 },
          ],
          remboursements: [
            { ref: 'R9R8R7R6R5R4', paiement: 'F6E5D4C3B2A1', date: '5 août 2026',
              motif: 'Article retourné', enAttente: false, montant: 25.00 },
          ],
          reconciliation: {
            marque: 'SANDRIZA', nbCommandes: 2, nbSquare: 2, nbRemboursementsSquare: 1,
            site: { brut: 244.38, rembourse: 25.00, fraisRetenus: 1.10, fraisRembourses: 0, net: 218.28 },
            square: { brut: 244.38, rembourse: 25.00, frais: 7.42, net: 211.96 },
            ecart: -6.32, equilibre: false,
          },
        },
        'paiements:charger': { ok: true, nb: 2, nbRemboursements: 1 },
        'paiements:masquer': { ok: true, nb: 3 },
        'paiements:reafficher': { ok: true, nb: 3 },
        identite: IDENTITE,
      },
    },
    {
      // Connecte, mais RIEN en cache : la fenetre invite a charger.
      nom: 'rien en memoire',
      id: '',
      reponses: {
        'paiements:lire': {
          ok: true, annee: 2026, annees: [2026], connecte: true, mode: 'production',
          bacASable: false, peutModifier: true, masquees: 0, charge: false,
          tuiles: null, paiements: [], remboursements: [], reconciliation: null,
        },
        identite: IDENTITE,
      },
    },
    {
      nom: 'square non configure',
      id: '',
      reponses: {
        'paiements:lire': {
          ok: true, annee: 2026, annees: [2026], connecte: false, mode: 'sandbox',
          bacASable: true, peutModifier: false, masquees: 0, charge: false,
          tuiles: null, paiements: [], remboursements: [], reconciliation: null,
        },
        identite: IDENTITE,
      },
    },
    {
      nom: 'refus de droit',
      id: '',
      reponses: {
        'paiements:lire': { ok: false, motif: 'droit' },
        identite: IDENTITE,
      },
    },
  ],

  // ── ARCHIVES ───────────────────────────────────────────────────────────────
  'archives.js': [
    {
      // ⚠ FORME REELLE de archives:liste (lignes du coeur Admin._archivesDonnees).
      nom: 'archives garnies',
      id: '',
      reponses: {
        'archives:liste': {
          ok: true, peutRembourser: true, peutReactiver: true,
          commandes: [
            { id: 'o1', num: 'CMD-2026-0412', date: '12 mai 2026', client: 'Marie Tremblay',
              courriel: 'marie@example.com', total: '154,26 $', statut: 'Livrée',
              rembourse: false, archivee: '27 juin 2026' },
            { id: 'o2', num: 'CMD-2026-0398', date: '2 mai 2026', client: 'Julie Gagnon',
              courriel: 'julie@example.com', total: '89,12 $', statut: 'Livrée',
              rembourse: true, archivee: '17 juin 2026' },
          ],
          retours: [
            { id: 'r1', num: 'CMD-2026-0355', date: '20 avr. 2026', client: 'Anne Roy',
              courriel: 'anne@example.com', statut: 'Complétée', motif: 'Taille trop petite',
              archivee: '10 juin 2026' },
          ],
          factures: [
            { id: 'f1', num: 'FAC-2026-0412', commande: 'CMD-2026-0412', date: '12 mai 2026',
              client: 'Marie Tremblay', courriel: 'marie@example.com', manuel: false,
              total: '154,26 $', statut: 'paid', archivee: '27 juin 2026' },
          ],
          remboursements: [
            { id: 'rb1', num: 'RMB-000031', date: '2026-06-01', commande: 'CMD-2026-0398',
              commandeId: 'o2', client: 'Julie Gagnon', type: 'Original',
              total: '89,12 $', archivee: '17 juin 2026' },
          ],
        },
        'archives:ouvrir': { ok: true },
        'archives:reactiver': { ok: true, num: 'CMD-2026-0412' },
        identite: IDENTITE,
      },
    },
    {
      nom: 'archives vides',
      id: '',
      reponses: {
        'archives:liste': { ok: true, peutRembourser: false, peutReactiver: false,
          commandes: [], retours: [], factures: [], remboursements: [] },
        identite: IDENTITE,
      },
    },
    {
      nom: 'refus de droit',
      id: '',
      reponses: {
        'archives:liste': { ok: false, motif: 'droit' },
        identite: IDENTITE,
      },
    },
  ],

  // ── NOTES DES MISES À JOUR ─────────────────────────────────────────────────
  'notes.js': [
    {
      // ⚠ FORME REELLE de notes:lire (les entrees NOTES de pont.js, brutes).
      nom: 'notes garnies',
      id: '',
      reponses: {
        'notes:lire': {
          ok: true, installee: '1.59.2', recentes: 12,
          entrees: [
            { v: '1.59.2', d: '2026-08-09', t: 'Les notes en fenêtre native',
              r: 'La boîte du site était la dernière surface web de l’application.',
              s: [{ h: 'Comment ça marche', p: ['Deux onglets, une entrée par version, dépliable.'] }] },
            { v: '1.59.1', d: '2026-08-09', t: 'Planifier un ramassage dans la fenêtre',
              r: 'Le formulaire s’ouvre dans la fenêtre native.', s: [] },
          ],
        },
        identite: IDENTITE,
      },
    },
    {
      nom: 'sans session',
      id: '',
      reponses: {
        'notes:lire': { ok: false, motif: 'session' },
        identite: IDENTITE,
      },
    },
  ],

  // ── MESSAGERIE CLIENTS ─────────────────────────────────────────────────────
  // ── CONFORMITE EUROPEENNE ──────────────────────────────────────────────────
  /* ⚠⚠ CET ECRAN A VECU SANS JEU DE REPONSES JUSQU AU 2026-09-24 : il etait
     declare << compile — execution NON eprouvee >>, ce qui veut dire que RIEN
     n executait son dessin. On lui en ecrit un le jour ou on y pose un pied de
     liste, parce qu un pied pose dans une fenetre que personne n execute ne se
     verifie nulle part — et szPied absent tue le dessin en entier, pas juste
     le pied.

     ⚠ FORME REELLE de config:conformite:donnees (Admin._conformiteDonnees) :
     `resume` vient de Conformite.resume() — une ligne par pays, TRIEE par code,
     avec les COMPTES (bloquants, avertissements, mandats) et non les listes.
     `detail` n est present QUE pour les pays qui manquent de quelque chose.

     ⚠ LES QUATRE ETATS SONT REPRESENTES ICI, ET C EST VOULU : pret, avertir,
     bloque, derogation. Un jeu qui n aurait que des pays prets ne dessinerait
     jamais les pastilles de refus — celles-la meme qui disent que la caisse se
     ferme. */
  'conformite.js': [
    {
      nom: 'registre garni — les quatre états, une adhésion échue',
      id: '',
      reponses: {
        'config:conformite:donnees': {
          ok: true,
          registre: {
            responsableUE: { nom: 'Dupont Représentation SARL',
              adresse: '12 rue des Halles, 75001 Paris, France',
              courriel: 'ue@exemple.fr', telephone: '+33 1 23 45 67 89' },
            ioss: { numero: 'IM3720000000', intermediaire: 'Fiscalis Europe BV' },
            pays: {
              DE: { mandataire: 'LUCID', notes: '', verifieLe: '2026-09-01',
                mandats: [{ flux: 'emballages', organisme: 'LUCID',
                  numero: 'DE1234567890123', valideJusqu: '2026-11-30' }] },
              FR: { mandataire: 'CITEO', notes: '', verifieLe: '2026-08-15',
                mandats: [{ flux: 'emballages', organisme: 'CITEO',
                  numero: 'FR212345_01XYZW', valideJusqu: '2027-12-31' },
                  { flux: 'textiles', organisme: 'Refashion',
                    numero: 'FR212345_02ABCD', valideJusqu: '2027-12-31' }] },
              IE: { mandataire: '', notes: '', verifieLe: '', mandats: [] },
              ES: { mandataire: '', notes: 'Dérogation le temps du dossier',
                verifieLe: '2026-07-02', mandats: [] },
            },
          },
          /* ⚠ TRIEE PAR CODE, comme Conformite.resume la rend : le tableau de
             la fenetre n ordonne pas lui-meme, et un jeu desordonne laisserait
             croire a un tri qui n existe pas. */
          resume: [
            { cc: 'DE', nom: 'Allemagne', etat: 'avertir', bloquants: 0,
              avertissements: 1, derogation: false, derogationMotif: '',
              mandats: 1, verifieLe: '2026-09-01' },
            { cc: 'ES', nom: 'Espagne', etat: 'derogation', bloquants: 2,
              avertissements: 0, derogation: true,
              derogationMotif: 'Dérogation le temps du dossier',
              mandats: 0, verifieLe: '2026-07-02' },
            { cc: 'FR', nom: 'France', etat: 'pret', bloquants: 0,
              avertissements: 0, derogation: false, derogationMotif: '',
              mandats: 2, verifieLe: '2026-08-15' },
            { cc: 'IE', nom: 'Irlande', etat: 'bloque', bloquants: 3,
              avertissements: 0, derogation: false, derogationMotif: '',
              mandats: 0, verifieLe: '' },
          ],
          /* ⚠ UNE ADHESION ECHUE ET UNE QUI APPROCHE : le bandeau change de ton
             entre les deux (<< dur >> si une seule est passee), et sans cas
             echu ce chemin ne serait jamais dessine. */
          echeances: [
            { cc: 'DE', nom: 'Allemagne', flux: 'emballages',
              valideJusqu: '2026-11-30', expire: false },
            { cc: 'ES', nom: 'Espagne', flux: 'textiles',
              valideJusqu: '2026-08-31', expire: true },
          ],
          detail: {
            IE: [
              { cle: 'rep-ue', gravite: 'bloquant', flux: '', motif: 'absent',
                // textes recopiés de conformite.js (EXIGENCES_UE, gpsr)
                quoi: "Personne responsable établie dans l'Union",
                base: 'Règlement (UE) 2023/988 sur la sécurité générale des produits, art. 16 — applicable depuis le 13 décembre 2024',
                pourquoi: "Aucun produit ne peut être offert à un consommateur de l'Union si aucun opérateur économique établi dans l'Union n'en répond. Son nom et son adresse doivent accompagner l'offre.",
                valideJusqu: '' },
            ],
            ES: [
              { cle: 'textiles-es', gravite: 'bloquant', flux: 'textiles',
                motif: 'expire', quoi: 'Adhésion textile',
                base: 'Ley 7/2022, art. 58',
                pourquoi: 'Une adhésion expirée vaut une adhésion absente.',
                valideJusqu: '2026-08-31' },
            ],
          },
          flux: { emballages: 'Emballages', textiles: 'Textiles' },
          paysNoms: { DE: 'Allemagne', ES: 'Espagne', FR: 'France', IE: 'Irlande' },
          intlLivraison: true,
          peutModifier: true,
        },
        'config:conformite:ecrire': { ok: true },
        identite: IDENTITE,
      },
    },
    {
      /* ⚠ LE REGISTRE VIDE EST L ETAT REEL DU DEPOT AUJOURD HUI, pas un cas
         tordu : les 27 pays sont fermes a la caisse parce que rien n est
         declare. C est normal, et l ecran doit le dessiner sans broncher. */
      nom: 'registre vide — les pays fermés',
      id: '',
      reponses: {
        'config:conformite:donnees': {
          ok: true,
          registre: { responsableUE: {}, ioss: {}, pays: {} },
          resume: [
            { cc: 'DE', nom: 'Allemagne', etat: 'bloque', bloquants: 2,
              avertissements: 0, derogation: false, derogationMotif: '',
              mandats: 0, verifieLe: '' },
          ],
          echeances: [],
          detail: {},
          flux: {}, paysNoms: { DE: 'Allemagne' },
          intlLivraison: false, peutModifier: false,
        },
        identite: IDENTITE,
      },
    },
    {
      nom: 'rôle sans conformité',
      id: '',
      reponses: {
        'config:conformite:donnees': { ok: false, motif: 'droit' },
        identite: IDENTITE,
      },
    },
  ],

  'messagerie.js': [
    {
      // ⚠ FORME REELLE de messagerie:liste (Admin._messagerieLigne) et :lire.
      nom: 'demandes en attente',
      id: '',
      reponses: {
        'messagerie:liste': {
          ok: true, onglet: 'pending',
          comptes: { attente: 2, repondues: 5, toutes: 7 },
          lignes: [
            { id: 'sup_1', commande: 'CMD-0002-22010', client: 'Josée Lafleur',
              courriel: 'josee@exemple.ca', raison: 'Question sur ma commande',
              statut: 'pending', date: '2026-08-08' },
            { id: 'sup_2', commande: 'CMD-0002-21970', client: 'Marc Dubé',
              courriel: 'marc@exemple.ca', raison: 'Article manquant',
              statut: 'pending', date: '2026-08-07' },
          ],
          retention: 12, peutModifier: true,
        },
        'messagerie:lire': {
          ok: true, id: 'sup_1', commande: 'CMD-0002-22010', client: 'Josée Lafleur',
          courriel: 'josee@exemple.ca', raison: 'Question sur ma commande',
          statut: 'pending', date: '2026-08-08',
          message: 'Bonjour, ma commande est-elle partie ? Merci.',
          reponse: '', reponduLe: '',
        },
        'messagerie:repondre': { ok: true, courriel: true },
        'messagerie:supprimer': { ok: true },
        identite: IDENTITE,
      },
    },
    {
      nom: 'rôle sans messagerie',
      id: '',
      reponses: {
        'messagerie:liste': { ok: false, motif: 'droit' },
        identite: IDENTITE,
      },
    },
    {
      // (2026-11-22) Configuration › Communications › Messagerie clients : la durée de conservation seule.
      nom: 'configuration (conservation)',
      id: 'config',
      reponses: {
        'messagerie:liste': { ok: true, onglet: 'pending', comptes: { attente: 0, repondues: 0, toutes: 0 }, lignes: [], retention: 12, peutModifier: true },
        'messagerie:retention': { ok: true, retention: 18 },
        identite: IDENTITE,
      },
    },
  ],

  // ── AVIS PRODUITS ──────────────────────────────────────────────────────────
  /* ⚠ LE PANNEAU DE DETAIL S ATTEINT PAR L ID D OUVERTURE : c est lui qui porte
     les VIGNETTES DE PHOTOS et leur retrait (#33), le geste qui manquait. Sans
     ce cas, il resterait invisible pour le controle. */
  'avis.js': [
    { nom: 'detail avec photos', id: 'rev_1', reponses: { identite: IDENTITE,
      'avis:liste': { ok: true, onglet: 'pending',
        comptes: { attente: 1, traites: 0, masques: 0, publies: 0, moyenne: 5 },
        lignes: [{ id: 'rev_1', statut: 'pending', note: 5, produit: 'Robe Aurore',
                   client: 'Josée Lafleur', verifie: true, date: '2026-08-08' }],
        total: 1, pages: 1, page: 0 },
      'avis:lire': { ok: true, id: 'rev_1', statut: 'pending', note: 5, produit: 'Robe Aurore',
        client: 'Josée Lafleur', verifie: true, date: '2026-08-08', titre: 'Superbe',
        texte: 'La robe tombe parfaitement.', reponse: '', reponduLe: '', approuveLe: '',
        commande: 'CMD-0002', taille: 'M', langue: 'Français', peutModifier: true,
        photos: 2, photosUrl: [IMAGE, IMAGE] },
      'avis:photoRetirer': { ok: true, restantes: 1 } } },
    { nom: 'detail en lecture seule', id: 'rev_1', reponses: { identite: IDENTITE,
      'avis:liste': { ok: true, onglet: 'pending',
        comptes: { attente: 1, traites: 0, masques: 0, publies: 0, moyenne: 5 },
        lignes: [{ id: 'rev_1', statut: 'pending', note: 5, produit: 'Robe Aurore',
                   client: 'Josée Lafleur', verifie: true, date: '2026-08-08' }],
        total: 1, pages: 1, page: 0 },
      'avis:lire': { ok: true, id: 'rev_1', statut: 'pending', note: 5, produit: 'Robe Aurore',
        client: 'Josée Lafleur', verifie: true, date: '2026-08-08', titre: '', texte: 'Bien.',
        reponse: '', reponduLe: '', approuveLe: '', commande: '', taille: '', langue: 'Français',
        peutModifier: false, photos: 1, photosUrl: ['https://img.exemple.ca/a.jpg'] } } },
    {
      // ⚠ FORME REELLE d avis:liste (Admin._avisLigne) et avis:lire.
      nom: 'file de moderation',
      id: '',
      reponses: {
        'avis:liste': {
          ok: true, onglet: 'pending',
          comptes: { attente: 2, traites: 5, masques: 1, publies: 4, moyenne: 4.25 },
          lignes: [
            { id: 'rev_1', statut: 'pending', note: 5, produit: 'Robe Élégance mi-longue',
              client: 'Josée Lafleur', verifie: true, date: '2026-08-08' },
            { id: 'rev_2', statut: 'pending', note: 2, produit: 'Manteau d’hiver Aurore',
              client: 'Marc Dubé', verifie: false, date: '2026-08-07' },
          ],
          total: 2, pages: 1, page: 0,
        },
        'avis:lire': {
          ok: true, id: 'rev_1', statut: 'pending', note: 5, produit: 'Robe Élégance mi-longue',
          client: 'Josée Lafleur', verifie: true, date: '2026-08-08',
          titre: 'Superbe qualité', texte: 'La robe tombe parfaitement, la couleur est fidèle aux photos.',
          reponse: '', reponduLe: '', approuveLe: '', commande: 'CMD-0002-22010',
          taille: 'M', langue: 'Français', photos: 1,
        },
        'avis:approuver': { ok: true, statut: 'published' },
        'avis:masquer': { ok: true, statut: 'hidden' },
        'avis:repondre': { ok: true },
        'avis:supprimer': { ok: true },
        identite: IDENTITE,
      },
    },
    {
      nom: 'rôle sans avis',
      id: '',
      reponses: {
        'avis:liste': { ok: false, motif: 'droit' },
        identite: IDENTITE,
      },
    },
  ],

  // ── RAMASSAGES ET RAPPORT ──────────────────────────────────────────────────
  'ramassages.js': [
    {
      // ⚠ FORME REELLE de ramassages:liste (Admin._ramassagesDonnees) : un
      // planifie et un annule (les deux etats de la pastille).
      nom: 'ramassages garnis',
      id: '',
      reponses: {
        'ramassages:liste': {
          ok: true,
          lignes: [
            { id: 'pk_1', transporteur: 'Postes Canada', logo: '📮', date: '2026-08-11',
              colis: 3, annule: false, confirmation: '0087512345', par: 'Bobby Brousseau',
              annulePar: '', commandes: ['CMD-0002-22010', 'CMD-0002-21988'] },
            { id: 'pk_2', transporteur: 'FedEx', logo: '📦', date: '2026-08-08',
              colis: 1, annule: true, confirmation: 'PU77821', par: 'Bobby Brousseau',
              annulePar: 'Bobby Brousseau', commandes: ['CMD-0002-21970'] },
          ],
        },
        'ramassages:annuler': { ok: true },
        'ramassages:planifier': { ok: true, date: '2026-08-11', total: 4,
          parties: ['Postes Canada ✓ (réf 0087512399)', 'FedEx ✓ (conf. PU77900)'], echec: false },
        'ramassages:preparer': {
          ok: true, date: '2026-08-11', adresse: '6845 rue Eugène-Achard, Québec QC', total: 4,
          groupes: [
            { cle: 'postes-canada', nom: 'Postes Canada', logo: '📮', colis: 3,
              commandes: ['CMD-0002-22010', 'CMD-0002-21988', 'CMD-0002-21970'], api: true },
            { cle: 'purolator', nom: 'Purolator', logo: '📦', colis: 1,
              commandes: ['CMD-0002-21944'], api: false },
          ],
        },
        // FORME REELLE d expeditions:rapport (Admin._rapportTransporteursDonnees).
        'expeditions:rapport': {
          ok: true, total: 4, totalFrais: 61.8,
          transporteurs: [
            { cle: 'postes-canada', nom: 'Postes Canada', logo: '📮', colis: 3, frais: 45.3, moyen: 15.1 },
            { cle: 'fedex', nom: 'FedEx', logo: '📦', colis: 1, frais: 16.5, moyen: 16.5 },
          ],
          expeditions: [
            { numero: 'CMD-0002-22010', date: '2026-08-07T14:00:00Z', transporteur: 'Postes Canada',
              logo: '📮', suivi: '7023210987654321', frais: 15.1, livree: false, ramasse: true },
            { numero: 'CMD-0002-21988', date: '2026-08-06T10:00:00Z', transporteur: 'FedEx',
              logo: '📦', suivi: '1Z999AA10123456784', frais: 16.5, livree: true, ramasse: false },
          ],
        },
        identite: IDENTITE,
      },
    },
    {
      nom: 'rôle sans expéditions',
      id: '',
      reponses: {
        'ramassages:liste': { ok: false, motif: 'droit' },
        identite: IDENTITE,
      },
    },
  ],

  // ── IMPRESSION DE CODES-BARRES ─────────────────────────────────────────────
  /* L'EXPLORATEUR EN FENÊTRE (#32). Le jeu porte des photos VARIÉES — une déjà
     traitée et liée, une vierge, une détourée, une en téléversement — sinon ni
     les pastilles, ni les colonnes, ni le volet d'aperçu ne seraient dessinés
     sur autre chose que du vide. */
  /* LA PHOTO EN GRAND (2026-10-01). Une IMAGE de vraie taille (1200 × 1600) :
     c est elle qui dit si l ajustement a la fenetre tient, et une image d un
     pixel aurait laisse croire que tout tenait. */
  'visionneuse.js': [
    {
      nom: 'photo ajustee a la fenetre',
      id: 'ph_1',
      exige: ['Photo'],
      reponses: { 'studio:vignettes': { ok: true, vignettes: { ph_1: IMAGE } } },
    },
    {
      nom: 'photo illisible',
      id: 'ph_x',
      exige: ['pas pu être lue'],
      reponses: { 'studio:vignettes': { ok: true, vignettes: {} } },
    },
  ],
  'explorateur.js': [
    {
      nom: 'liste garnie',
      id: '',
      /* ⚠ LE PANIER DU STUDIO EST DEJA GARNI (2026-10-01) : l explorateur doit
         rouvrir avec ces photos COCHEES — c etait le defaut, il repartait vide. */
      exige: ['déjà au Studio'],
      reponses: {
        'panier:lire': { ok: true, quand: 1757000000000, photos: [{ id: 'ph_1' }, { id: 'ph_3' }] },
        'studio:explorer': {
          ok: true, charge: true, peutModifier: true,
          total: 34, trouvees: 34, page: 0, taille: 500, pages: 1,
          photos: [
            { id: 'ph_1', code: 'PH-000101', nom: 'Robe noire — face',
              apercu: IMAGE, enAttente: false, isole: true,
              fond: 'studio', lieId: 'prod_1', lieNom: 'Robe Élégance', lieSku: 'ROB-0001',
              poids: 184320, statut: 'pret', lotId: 'lot_a', lotNom: 'Import du 12 août',
              /* ⚠ CELLE-CI EST ANNULABLE (lot 3e). Sans au moins une photo qui
                 porte un etat precedent, la pastille << ↩ >> et le bouton du
                 pied resteraient GRISES dans tous les cas : le voile de
                 confirmation, qui remplace cinq cents images d un coup, ne
                 serait dessine nulle part. */
              faits: ['detourage'], annulable: true, annulableQuoi: 'detourage',
              annulableLe: 1755600000000, annulableRetabli: false,
              /* ⚠ SA FICHE PRODUIT EST EN RETARD (lot 3f) : sans au moins une
                 photo dans cet etat, la pastille << ⚠ fiche >> et le bouton
                 << Mettre a jour la fiche >> ne seraient dessines nulle part. */
              produitPoussee: true, produitLe: 1755500000000, produitEnRetard: true },
            { id: 'ph_2', code: 'PH-000102', nom: 'Robe noire — dos',
              apercu: IMAGE, enAttente: false, isole: false,
              fond: '', lieId: 'prod_1', lieNom: 'Robe Élégance', lieSku: 'ROB-0001',
              poids: 2201400, statut: 'pret', lotId: 'lot_a', lotNom: 'Import du 12 août', faits: [] },
            { id: 'ph_3', code: 'PH-000103', nom: 'Manteau beige',
              apercu: IMAGE, enAttente: false, isole: false,
              fond: '', lieId: null, lieNom: '', lieSku: '', poids: 310000, statut: 'pret',
              /* Celle-ci vient d un RETOUR : son bouton dit << Retablir >>, pas
                 << Annuler >> — deux libelles, deux chemins a eprouver. */
              lotId: '', lotNom: '', faits: ['humain'],
              annulable: true, annulableQuoi: 'humain', annulableLe: 1755600000000,
              annulableRetabli: true },
            { id: 'ph_4', code: 'PH-000104', nom: 'Foulard gris', apercu: '', enAttente: true,
              isole: false, fond: '', lieId: null, lieNom: '', lieSku: '', poids: 0,
              statut: 'televersement', lotId: '', lotNom: '', faits: [] },
            /* ⚠ TRENTE PHOTOS DE PLUS, AVEC UNE VRAIE VIGNETTE (2026-09-30). Quatre
               lignes a image cassee ne montraient ni la pagination ni la hauteur
               reelle d une ligne : sa phototheque de 64 photos DEFILAIT (capture),
               et aucun banc ne pouvait le voir. */
          ].concat(Array.from({ length: 30 }, function(_, k){
            return { id: 'ph_x' + k, code: 'PH-0000' + (60 - k), nom: 'IMG_0' + (204 - k) + '.JPG',
              apercu: IMAGE, enAttente: false, isole: false, fond: '', lieId: null, lieNom: '', lieSku: '',
              poids: 55000 + k * 3700, statut: 'pret', lotId: '', lotNom: '', faits: [] };
          })),
          tousLesIds: ['ph_1', 'ph_2', 'ph_3', 'ph_4'].concat(Array.from({ length: 30 }, function(_, k){ return 'ph_x' + k; })),
          filtres: [
            { cle: 'traitee', nom: 'A déjà reçu un traitement' },
            { cle: 'nonTraitee', nom: 'Jamais traitée' },
            { cle: 'isolee', nom: 'Détourée (fond transparent)' },
            // Les sept que le site envoie vraiment (photos.js, EXPL_FILTRES).
            { cle: 'nonIsolee', nom: 'Fond d’origine' },
            { cle: 'liee', nom: 'Rattachée à un produit' },
            { cle: 'orpheline', nom: 'Aucun produit' },
            { cle: 'enAttente', nom: 'Téléversement en cours' },
          ],
          traitements: [
            { cle: 'detourage', nom: 'Détourage' },
            { cle: 'fantome', nom: 'Mannequin retiré' },
            { cle: 'humain', nom: 'Porté par un mannequin' },
          ],
          fonds: ['studio'],
          lots: [{ cle: 'lot_a', nom: 'Import du 12 août' }],
        },
        'photos:annulerLot': { ok: true, total: 2, faites: 2, sansPrecedent: 0, echecs: [] },
        'photos:appliquerLot': { ok: true, total: 4, faites: 2, nonLiees: 1, incertaines: 1, echecs: [] },
        'session:activite': { ok: true },
        identite: IDENTITE,
      },
    },
    {
      nom: 'voile du retour en arriere',
      /* ⚠ CE SCÉNARIO OUVRE UNE SURCOUCHE, DONC TOUT LE FOND EST ESTOMPÉ ET
         EXEMPTÉ : le relevé de contraste n’y juge qu’une poignée de textes. Si la
         surcouche cessait de s’ouvrir, le rendu resterait maigre — et VERT. C’est
         exactement « un écran non regardé qui se lit comme un écran propre ».
         L’exigence ci-dessous est ce qui l’empêche. */
      /* (2026-11-27) La boite est devenue une vraie fenetre (szConfirmer) : son titre ne porte plus la fleche.
         Hors du pont (ce banc), le socle la dessine dans la page — c est ce repli qui est lu ici. */
      exige: ['Revenir à l’état précédent'],
      id: 'annuler',
      reponses: {
        'studio:explorer': {
          ok: true, charge: true, peutModifier: true,
          total: 4, trouvees: 4, page: 0, taille: 500, pages: 1,
          photos: [
            { id: 'ph_1', code: 'PH-000101', nom: 'Robe noire — face',
              apercu: 'https://img.sandriza.com/divers/p1.jpg', enAttente: false, isole: true,
              fond: 'studio', lieId: 'prod_1', lieNom: 'Robe Élégance', lieSku: 'ROB-0001',
              poids: 184320, statut: 'pret', lotId: 'lot_a', lotNom: 'Import du 12 août',
              /* ⚠ CELLE-CI EST ANNULABLE (lot 3e). Sans au moins une photo qui
                 porte un etat precedent, la pastille << ↩ >> et le bouton du
                 pied resteraient GRISES dans tous les cas : le voile de
                 confirmation, qui remplace cinq cents images d un coup, ne
                 serait dessine nulle part. */
              faits: ['detourage'], annulable: true, annulableQuoi: 'detourage',
              annulableLe: 1755600000000, annulableRetabli: false },
            { id: 'ph_2', code: 'PH-000102', nom: 'Robe noire — dos',
              apercu: 'https://img.sandriza.com/divers/p2.jpg', enAttente: false, isole: false,
              fond: '', lieId: 'prod_1', lieNom: 'Robe Élégance', lieSku: 'ROB-0001',
              poids: 2201400, statut: 'pret', lotId: 'lot_a', lotNom: 'Import du 12 août', faits: [] },
            { id: 'ph_3', code: 'PH-000103', nom: 'Manteau beige',
              apercu: 'https://img.sandriza.com/divers/p3.jpg', enAttente: false, isole: false,
              fond: '', lieId: null, lieNom: '', lieSku: '', poids: 310000, statut: 'pret',
              /* Celle-ci vient d un RETOUR : son bouton dit << Retablir >>, pas
                 << Annuler >> — deux libelles, deux chemins a eprouver. */
              lotId: '', lotNom: '', faits: ['humain'],
              annulable: true, annulableQuoi: 'humain', annulableLe: 1755600000000,
              annulableRetabli: true },
            { id: 'ph_4', code: 'PH-000104', nom: 'Foulard gris', apercu: '', enAttente: true,
              isole: false, fond: '', lieId: null, lieNom: '', lieSku: '', poids: 0,
              statut: 'televersement', lotId: '', lotNom: '', faits: [] },
          ],
          tousLesIds: ['ph_1', 'ph_2', 'ph_3', 'ph_4'],
          filtres: [
            { cle: 'traitee', nom: 'A déjà reçu un traitement' },
            { cle: 'nonTraitee', nom: 'Jamais traitée' },
            { cle: 'isolee', nom: 'Détourée (fond transparent)' },
            { cle: 'orpheline', nom: 'Aucun produit' },
          ],
          traitements: [
            { cle: 'detourage', nom: 'Détourage' },
            { cle: 'fantome', nom: 'Mannequin retiré' },
            { cle: 'humain', nom: 'Porté par un mannequin' },
          ],
          fonds: ['studio'],
          lots: [{ cle: 'lot_a', nom: 'Import du 12 août' }],
        },
        'photos:annulerLot': { ok: true, total: 2, faites: 2, sansPrecedent: 0, echecs: [] },
        'session:activite': { ok: true },
        identite: IDENTITE,
      },
    },
    {
      nom: 'voile de mise a jour de la vitrine',
      /* ⚠ CE SCÉNARIO OUVRE UNE SURCOUCHE, DONC TOUT LE FOND EST ESTOMPÉ ET
         EXEMPTÉ : le relevé de contraste n’y juge qu’une poignée de textes. Si la
         surcouche cessait de s’ouvrir, le rendu resterait maigre — et VERT. C’est
         exactement « un écran non regardé qui se lit comme un écran propre ».
         L’exigence ci-dessous est ce qui l’empêche. */
      exige: ['C’est ce que la boutique affichera'],
      id: 'appliquer',
      reponses: {
        'studio:explorer': {
          ok: true, charge: true, peutModifier: true,
          total: 4, trouvees: 4, page: 0, taille: 500, pages: 1,
          photos: [
            { id: 'ph_1', code: 'PH-000101', nom: 'Robe noire — face',
              apercu: 'https://img.sandriza.com/divers/p1.jpg', enAttente: false, isole: true,
              fond: 'studio', lieId: 'prod_1', lieNom: 'Robe Élégance', lieSku: 'ROB-0001',
              poids: 184320, statut: 'pret', lotId: 'lot_a', lotNom: 'Import du 12 août',
              /* ⚠ CELLE-CI EST ANNULABLE (lot 3e). Sans au moins une photo qui
                 porte un etat precedent, la pastille << ↩ >> et le bouton du
                 pied resteraient GRISES dans tous les cas : le voile de
                 confirmation, qui remplace cinq cents images d un coup, ne
                 serait dessine nulle part. */
              faits: ['detourage'], annulable: true, annulableQuoi: 'detourage',
              annulableLe: 1755600000000, annulableRetabli: false },
            { id: 'ph_2', code: 'PH-000102', nom: 'Robe noire — dos',
              apercu: 'https://img.sandriza.com/divers/p2.jpg', enAttente: false, isole: false,
              fond: '', lieId: 'prod_1', lieNom: 'Robe Élégance', lieSku: 'ROB-0001',
              poids: 2201400, statut: 'pret', lotId: 'lot_a', lotNom: 'Import du 12 août', faits: [] },
            { id: 'ph_3', code: 'PH-000103', nom: 'Manteau beige',
              apercu: 'https://img.sandriza.com/divers/p3.jpg', enAttente: false, isole: false,
              fond: '', lieId: null, lieNom: '', lieSku: '', poids: 310000, statut: 'pret',
              /* Celle-ci vient d un RETOUR : son bouton dit << Retablir >>, pas
                 << Annuler >> — deux libelles, deux chemins a eprouver. */
              lotId: '', lotNom: '', faits: ['humain'],
              annulable: true, annulableQuoi: 'humain', annulableLe: 1755600000000,
              annulableRetabli: true },
            { id: 'ph_4', code: 'PH-000104', nom: 'Foulard gris', apercu: '', enAttente: true,
              isole: false, fond: '', lieId: null, lieNom: '', lieSku: '', poids: 0,
              statut: 'televersement', lotId: '', lotNom: '', faits: [] },
          ],
          tousLesIds: ['ph_1', 'ph_2', 'ph_3', 'ph_4'],
          filtres: [
            { cle: 'traitee', nom: 'A déjà reçu un traitement' },
            { cle: 'nonTraitee', nom: 'Jamais traitée' },
            { cle: 'isolee', nom: 'Détourée (fond transparent)' },
            { cle: 'orpheline', nom: 'Aucun produit' },
          ],
          traitements: [
            { cle: 'detourage', nom: 'Détourage' },
            { cle: 'fantome', nom: 'Mannequin retiré' },
            { cle: 'humain', nom: 'Porté par un mannequin' },
          ],
          fonds: ['studio'],
          lots: [{ cle: 'lot_a', nom: 'Import du 12 août' }],
        },
        'photos:annulerLot': { ok: true, total: 2, faites: 2, sansPrecedent: 0, echecs: [] },
        'session:activite': { ok: true },
        identite: IDENTITE,
      },
    },
  ],

  'codesbarres.js': [
    {
      // ⚠ FORME REELLE de codesbarres:liste / codesbarres:produit (pont.js) :
      // un produit avec SKU (stock bas), un en rupture, un SANS SKU.
      nom: 'liste garnie',
      id: '',
      reponses: {
        'codesbarres:liste': {
          ok: true,
          lignes: [
            { id: 'prod_1', sku: 'ROB-0001', nom: 'Robe Élégance mi-longue', categorie: 'Robes', stock: 24, bas: false },
            { id: 'prod_2', sku: 'MAN-0002', nom: 'Manteau d’hiver Aurore', categorie: 'Manteaux', stock: 0, bas: true },
            { id: 'prod_3', sku: '', nom: 'Jupe plissée Camélia', categorie: 'Jupes', stock: 7, bas: false },
          ],
          total: 3, pages: 1, page: 0,
          cats: [{ cle: 'robes', nom: 'Robes' }, { cle: 'manteaux', nom: 'Manteaux' }, { cle: 'jupes', nom: 'Jupes' }],
        },
        'codesbarres:produit': {
          ok: true, id: 'prod_1', nom: 'Robe Élégance mi-longue',
          variantes: [
            { taille: 'S', couleur: 'Noir', sku: 'ROB-0001-S-NOI', stock: 8 },
            { taille: 'M', couleur: 'Noir', sku: 'ROB-0001-M-NOI', stock: 0 },
            { taille: 'M', couleur: 'Rouge', sku: 'ROB-0001-M-ROU', stock: 16 },
          ],
        },
        'stock:etiquettes': { ok: true, envoyees: 24, imprimante: 'Zebra ZD410' },
        /* ⚠ LE VERDICT DE LISIBILITÉ, avec un code TROP LONG : sans un cas qui
           refuse, la surcouche « ces codes ne se scanneront pas » ne serait
           jamais dessinée — et c'est justement l'écran qui devait manquer. */
        'etiquettes:lisibilite': {
          ok: true, dpi: 203, largeurPo: 2, examines: 3,
          problemes: [
            { sku: 'ROB-0001-XXL-BOURGOGNE', nom: 'Robe Élégance mi-longue',
              encode: 'ROB0001XXLBOURGOGNE', modules: 209, points: 1, largeurMiniPo: 2.1 },
          ],
        },
        identite: IDENTITE,
      },
    },
    {
      /* Le GARDE-FOU : un SKU trop long pour l'étiquette. L'écran qui empêche
         l'erreur doit être contrôlé comme les autres. */
      nom: 'garde-fou du code illisible',
      id: 'lisibilite',
      reponses: {
        'codesbarres:liste': {
          ok: true, lignes: [], total: 0, pages: 1, page: 0, cats: [],
        },
        'etiquettes:lisibilite': {
          ok: true, dpi: 203, largeurPo: 2, examines: 1,
          problemes: [
            { sku: 'ROB-0001-XXL-BOURGOGNE', nom: 'Robe Élégance mi-longue',
              encode: 'ROB0001XXLBOURGOGNE', modules: 209, points: 1, largeurMiniPo: 2.1 },
          ],
        },
        'stock:etiquettes': { ok: true, envoyees: 3, imprimante: 'Zebra ZD410' },
        identite: IDENTITE,
      },
    },
    {
      nom: 'rôle sans inventaire',
      id: '',
      reponses: {
        'codesbarres:liste': { ok: false, motif: 'droit' },
        identite: IDENTITE,
      },
    },
  ],

  // ── CLIENTS (la liste) ─────────────────────────────────────────────────────
  'clients.js': [
    {
      // ⚠ FORME REELLE de clients:liste (pont.js -> Admin._clientLigne).
      nom: 'liste garnie',
      id: '',
      reponses: {
        'clients:liste': {
          ok: true,
          /* ⚠ `segment` et `segLabel` VIENNENT DU SITE (Analytics._segmentCoeur,
             appelé par Admin._clientLigne) — ajoutés au jeu le 2026-09-24 avec
             la colonne Segment (#150). Sans eux la colonne ne serait jamais
             dessinée, et le jeu ne porterait pas la réponse qu'on lui demande.
             ⚠ CINQ LIGNES POUR COUVRIR LES CINQ CLÉS : chacune a sa pastille,
             et `prospect`/`inactif` partagent le gris — un jeu qui n'en montre
             qu'une n'éprouve pas le choix de couleur. */
          lignes: [
            { id: 'usr_1', nom: 'Josée Lafleur', courriel: 'josee@exemple.ca', commandes: 12,
              achats: 1450.25, segment: 'vip', segLabel: 'VIP',
              actif: true, supprime: false, cree: '2025-11-02T10:00:00Z' },
            { id: 'usr_2', nom: 'Marc Dubé', courriel: 'marc@exemple.ca', commandes: 1,
              achats: 89.95, segment: 'nouveau', segLabel: 'Nouveau',
              actif: false, supprime: false, cree: '2026-03-14T09:00:00Z' },
            { id: 'usr_3', nom: 'Anne Roy', courriel: 'anne@exemple.ca', commandes: 0,
              achats: 0, segment: 'prospect', segLabel: 'Prospect',
              actif: false, supprime: true, cree: '2026-01-20T15:00:00Z' },
            { id: 'usr_4', nom: 'Paul Gagné', courriel: 'paul@exemple.ca', commandes: 3,
              achats: 289.50, segment: 'regulier', segLabel: 'Régulier',
              actif: true, supprime: false, cree: '2026-02-08T11:00:00Z' },
            { id: 'usr_5', nom: 'Luc Bernard', courriel: 'luc@exemple.ca', commandes: 2,
              achats: 210.00, segment: 'inactif', segLabel: 'Inactif',
              actif: true, supprime: false, cree: '2025-08-19T13:00:00Z' },
          ],
          total: 5, pages: 1, page: 0, onglet: 'active',
          comptes: { actifs: 42, inactifs: 5, supprimes: 2 },
        },
        'clients:ouvrir': { ok: true },
        identite: IDENTITE,
      },
    },
    {
      nom: 'rôle sans clients',
      id: '',
      reponses: {
        'clients:liste': { ok: false, motif: 'droit' },
        identite: IDENTITE,
      },
    },
  ],

  // ── NOS COLLECTIONS (la liste) ─────────────────────────────────────────────
  'collections.js': [
    {
      // ⚠ FORME REELLE de collections:liste (pont.js).
      nom: 'liste garnie',
      id: '',
      reponses: {
        'collections:liste': {
          ok: true,
          lignes: [
            { id: 'col_1', nom: 'Élégance d’automne', saison: 'Automne 2026', articles: 14,
              active: true, description: 'Les pièces chaudes de la saison.', cree: '2026-08-01T10:00:00Z' },
            { id: 'col_2', nom: 'Soirées d’été', saison: 'Été 2026', articles: 8,
              active: false, description: '', cree: '2026-05-10T10:00:00Z' },
          ],
        },
        'collections:ouvrir': { ok: true },
        'collections:nouvelle': { ok: true },
        identite: IDENTITE,
      },
    },
    {
      nom: 'rôle sans collections',
      id: '',
      reponses: {
        'collections:liste': { ok: false, motif: 'droit' },
        identite: IDENTITE,
      },
    },
  ],

  // ── FOURNISSEURS (la liste) ────────────────────────────────────────────────
  /* ⚠ LA SUPPRESSION MANQUAIT (#33) : la fenetre le disait dans son en-tete, et
     l ecran web qui la portait ne s ouvre plus. Deux cas — avec et sans le
     droit — parce que la colonne entiere disparait sans lui. */
  'fournisseurs.js': [
    { nom: 'suppression permise', id: '', reponses: { identite: IDENTITE,
      'fournisseurs:liste': { ok: true, total: 1, peutSupprimer: true,
        lignes: [{ id: 'sup_1', nom: 'Textiles Nord', contact: 'Ana Roy', courriel: 'ana@nord.ca',
                   telephone: '514 555-0100', site: 'nord.ca', categories: ['Robes'], actif: true }] },
      'fournisseurs:supprimer': { ok: true, nom: 'Textiles Nord', rattaches: 3 } } },
    { nom: 'suppression refusee au role', id: '', reponses: { identite: IDENTITE,
      'fournisseurs:liste': { ok: true, total: 1, peutSupprimer: false,
        lignes: [{ id: 'sup_1', nom: 'Textiles Nord', contact: '', courriel: '', telephone: '',
                   site: '', categories: [], actif: false }] } } },
    {
      // ⚠ FORME REELLE de fournisseurs:liste (pont.js -> Admin._fournisseurLigne).
      nom: 'liste garnie',
      id: '',
      reponses: {
        'fournisseurs:liste': {
          ok: true,
          total: 2,
          lignes: [
            { id: 'sup_1', nom: 'Frank Lyman Design', contact: 'Julie Caron',
              courriel: 'wholesale@franklyman.com', telephone: '514-384-3000',
              site: 'franklyman.com', categories: ['Robes', 'Hauts'], actif: true,
              achats: { achats12: 18420.5, bons12: 6, ouverts: 2, valeurOuverte: 3120, delaiJours: 9.5, nbDelais: 4 } },
            { id: 'sup_2', nom: 'Emballages Préstige', contact: '',
              courriel: 'ventes@emballages-prestige.ca', telephone: '',
              site: '', categories: [], actif: false },
          ],
        },
        'fournisseurs:ouvrir': { ok: true },
        'fournisseurs:nouveau': { ok: true },
        identite: IDENTITE,
      },
    },
    {
      nom: 'rôle sans fournisseurs',
      id: '',
      reponses: {
        'fournisseurs:liste': { ok: false, motif: 'droit' },
        identite: IDENTITE,
      },
    },
  ],

  // ── NOS RETOURS (la liste) ─────────────────────────────────────────────────
  'retours.js': [
    {
      // ⚠ FORME REELLE de retours:liste (pont.js -> Admin._retourLigne) :
      // une expiration imminente, une etiquette reelle, un suivi.
      nom: 'liste garnie',
      id: '',
      reponses: {
        'retours:liste': {
          ok: true,
          onglet: 'pending',
          comptes: { pending: 2, approved: 1, in_transit: 1, expiring_soon: 1,
            received: 0, disputed: 0, rejected: 1, completed: 3, all: 8 },
          lignes: [
            { id: 'ret_1', commande: 'CMD-0002-22010', client: 'Josée Lafleur',
              courriel: 'josee@exemple.ca', motif: 'Taille trop petite', statut: 'pending',
              statutLibelle: 'En attente', date: '2026-08-07T14:00:00Z',
              expireBientot: true, expireLe: '2026-08-12', expireAuto: false,
              suivi: '', etiquette: '', fraisBoutique: false },
            { id: 'ret_2', commande: 'CMD-0002-21988', client: 'Marc Dubé',
              courriel: 'marc@exemple.ca', motif: 'Couleur différente des photos', statut: 'pending',
              statutLibelle: 'En attente', date: '2026-08-06T09:00:00Z',
              expireBientot: false, expireLe: '', expireAuto: false,
              suivi: '1Z999AA10123456784', etiquette: 'reelle', fraisBoutique: true },
          ],
        },
        'retours:ouvrir': { ok: true },
        identite: IDENTITE,
      },
    },
    {
      nom: 'rôle sans retours',
      id: '',
      reponses: {
        'retours:liste': { ok: false, motif: 'droit' },
        identite: IDENTITE,
      },
    },
  ],

  // ── FACTURES (la liste) ────────────────────────────────────────────────────
  'factures.js': [
    {
      // FORME REELLE de factures:liste depuis 1.61.0 : lignes + tuiles +
      // droits + clients (etat de compte). Les gestes paraissent.
      nom: 'facturation complete',
      id: '',
      reponses: {
        'factures:liste': {
          ok: true,
          lignes: [
            { id: 'i1', numero: 'FAC-2026-0512', commande: 'CMD-2026-0512',
              client: 'Marie Tremblay', courriel: 'marie@example.com',
              date: '2026-08-01T10:00:00Z', echeance: '2026-08-31T10:00:00Z',
              total: 154.26, statut: 'unpaid', statutLibelle: 'Non payée' },
            { id: 'i2', numero: 'FAC-2026-0498', commande: 'CMD-2026-0498',
              client: 'Julie Gagnon', courriel: 'julie@example.com',
              date: '2026-07-15T10:00:00Z', echeance: '2026-08-14T10:00:00Z',
              total: 89.12, statut: 'paid', statutLibelle: 'Payée' },
          ],
          tuiles: { total: 243.38, encaisse: 89.12, aRecevoir: 154.26,
            rembourse: 25.00, nbRemboursements: 1, depenses: 1200.50,
            annee: 2026, nb: 2,
            age: { courant: { montant: 0, nb: 0 }, j30: { montant: 0, nb: 0 }, j60: { montant: 154.26, nb: 1 }, plus: { montant: 0, nb: 0 } } },
          peutEncaisser: true, peutSupprimer: true,
          clients: [
            { id: 'u1', nom: 'Marie Tremblay', courriel: 'marie@example.com' },
            { id: 'u2', nom: 'Julie Gagnon', courriel: 'julie@example.com' },
          ],
        },
        'factures:ouvrir': { ok: true },
        'factures:payer': { ok: true, num: 'FAC-2026-0512' },
        'factures:supprimer': { ok: true, num: 'FAC-2026-0512' },
        'factures:etat': { ok: true },
        identite: IDENTITE,
      },
    },
    {
      // VIEUX SITE : factures:liste sans tuiles ni droits ni clients — la
      // fenetre cache tuiles et gestes et reste une liste de consultation.
      nom: 'vieux site (liste seule)',
      id: '',
      reponses: {
        'factures:liste': {
          ok: true,
          lignes: [
            { id: 'i1', numero: 'FAC-2026-0512', commande: 'CMD-2026-0512',
              client: 'Marie Tremblay',
              date: '2026-08-01T10:00:00Z', echeance: '2026-08-31T10:00:00Z',
              total: 154.26, statut: 'unpaid', statutLibelle: 'Non payée' },
          ],
        },
        'factures:ouvrir': { ok: true },
        identite: IDENTITE,
      },
    },
    {
      nom: 'liste vide',
      id: '',
      reponses: {
        'factures:liste': { ok: true, lignes: [] },
        identite: IDENTITE,
      },
    },
    {
      nom: 'refus de droit',
      id: '',
      reponses: {
        'factures:liste': { ok: false, motif: 'droit' },
        identite: IDENTITE,
      },
    },
  ],

  'produit.js': [
    {
      nom: 'création',
      id: '',
      reponses: {
        'produit:contexte': _produitContexte(),
        'produit:lire': { ok: true, fiche: null },
        'produit:sku': { ok: true, sku: 'ROB-0007', configure: true },
        'produit:nipExige': { ok: true, exige: false },
        'produit:nip': { ok: true, valide: true, exige: false },
        'photos:liste': {
          ok: true, session: true,
          photos: [
            { id: 'ph_0001', code: 'PH-0001', nom: 'Robe noire, devant', src: IMAGE,
              rattacheA: 'Robe cintrée', codeProduit: 'ROB-0001', poids: 184320 },
            // Une photo NON rattachée : la fiche de détail doit savoir le dire
            // plutôt que d'afficher un vide.
            { id: 'ph_0002', code: 'PH-0002', nom: 'Chemisier ivoire', src: IMAGE,
              rattacheA: '', codeProduit: '', poids: 96000 },
          ],
        },
        // Aucun brouillon à reprendre : c'est le cas ordinaire.
        'produit:brouillonLire': { ok: true, brouillon: null },
        'produit:brouillonEcrire': { ok: true },
        'produit:brouillonJeter': { ok: true },
        'produit:changements': { ok: true, entrees: [] },
        'produit:historique': { ok: true, entrees: [] },
        'produit:decrire': { ok: true, nom: 'Robe Cintrée Lainage d’Automne', texte: 'Une robe cintrée à la coupe nette, taillée dans un lainage souple.' },
        'produit:enregistrer': { ok: true, id: 'p_0009' },
        'verrou:prendre': VERROU,
        identite: IDENTITE,
      },
    },
    {
      nom: 'brouillon à reprendre',
      id: '',
      reponses: Object.assign({}, {
        'produit:contexte': _produitContexte(),
        'produit:lire': { ok: true, fiche: null },
        'produit:sku': { ok: true, sku: 'ROB-0007', configure: true },
        'produit:nipExige': { ok: true, exige: true },
        'produit:nip': { ok: true, valide: true, exige: true },
        'photos:liste': { ok: true, session: true, photos: [] },
        // ⚠ LE VOILE DE REPRISE NE S'ÉPROUVE QUE S'IL Y A UN BROUILLON. Sans ce
        // cas, tout le code de restauration ne serait jamais exécuté — et c'est
        // du code qui touche à la saisie de quelqu'un.
        'produit:brouillonLire': {
          ok: true, ilYaMin: 4,
          brouillon: {
            ts: 1770000000000,
            name: 'Robe cintrée (en cours)',
            category: 'robes',
            price: '129.95',
            acquisitionCost: '48.00',
            weight: '0.42',
            regime: 'normal',
            retours: 'accepte',
            stock: [{ color: 'Noir', size: 'M', qty: 4, warehouseId: 'wh_0001', threshold: 3 }],
          },
        },
        'produit:brouillonEcrire': { ok: true },
        'produit:brouillonJeter': { ok: true },
        'produit:changements': { ok: true, entrees: [] },
        'produit:historique': { ok: true, entrees: [] },
        'produit:decrire': { ok: true, texte: '' },
        'produit:enregistrer': { ok: true, id: 'p_0009' },
        'verrou:prendre': VERROU,
        identite: IDENTITE,
      }),
    },
    {
      nom: 'modification, avec journal',
      id: 'p_0001',
      reponses: {
        /* (2026-10-19) Deux photos du Studio étiquetées pour cette fiche, pas encore posées : la fiche les PROPOSE. */
        'studio:retours': { ok: true, retours: [], prevues: [{ id: 'ph_s1', code: 'PH-000120', role: 'dos', url: 'https://img.sandriza.com/divers/p2.jpg' },
          { id: 'ph_s2', code: 'PH-000121', role: 'autre', url: 'https://img.sandriza.com/divers/p3.jpg' }] },
        /* L apercu boutique (2026-09-26) : la FORME de produit:apercu — la carte
           de la grille, son libelle et les quatre chiffres, avec les classes que
           pose le site (Admin._pfApercuHtml). Sert a mesurer le fond de l apercu. */
        'produit:apercu': { ok: true,
          css: '.pf-prev-card-bg{background:#f5f4f2;padding:1.25rem}.pf-prev-card-label{font-size:.68rem;text-transform:uppercase;letter-spacing:1.5px;color:#686868}.pf-prev-card-wrap{max-width:260px}.pf-prev-stats{display:grid;grid-template-columns:1fr 1fr;gap:.5rem;margin-top:1rem}.pf-stat{background:#fff;border:1px solid #e5e5e5;border-radius:8px;padding:.6rem .75rem;display:flex;flex-direction:column}.pf-stat span{font-weight:700}.pf-stat small{font-size:.7rem;color:#686868}.carte-b{background:#fff;color:#1a1a1a}.carte-b .img{height:170px;background:linear-gradient(135deg,#c49a6c,#b08a5f);display:flex;align-items:center;justify-content:center;color:#fff;font-style:italic}.carte-b .txt{padding:.5rem .7rem}',
          html: '<div class="pf-prev-card-bg"><div class="pf-prev-card-label">Grille boutique</div><div class="pf-prev-card-wrap"><div class="carte-b"><div class="img">Ajouter une photo</div><div class="txt">Robes<br><b>Robe cintrée</b><br>129,95 $</div></div></div><div class="pf-prev-stats"><div class="pf-stat"><span>3</span><small>tailles</small></div><div class="pf-stat"><span>2</span><small>couleurs</small></div><div class="pf-stat"><span style="color:var(--c-text)">Régulier</span><small>prix</small></div><div class="pf-stat"><span style="color:var(--c-success)">Actif</span><small>statut</small></div></div></div>' },
        'produit:contexte': _produitContexte(),
        'produit:lire': {
          ok: true,
          fiche: {
            id: 'p_0001',
            sku: 'ROB-0001',
            name: 'Robe cintrée',
            description: 'Une coupe nette, un lainage souple.',
            category: 'robes',
            price: 129.95,
            compareAtPrice: 159.95,
            acquisitionCost: 48,
            weight: 0.42,
            active: true,
            supplierId: 'sup_0001',
            sizeGuideId: 'sg_0003',
            genre: 'femme',
            ageGroup: 'adulte',
            style: 'chic',
            finalSale: false,
            liquidation: false,
            noReturn: false,
            images: [IMAGE],
            // ⚠ CES CHAMPS-LÀ SONT CEUX QUE LA FENÊTRE LIT (remplir) : sans
            // eux, ni la photo, ni les jetons, ni la carte des variantes de
            // couleur ne se dessinaient au chargement — le jeu n'atteignait
            // pas le dessin qu'il prétendait éprouver.
            image: IMAGE,
            sizes: ['M', 'G'],
            colors: ['Noir', 'Bleu marine'],
            // (8.27.0) Une variante SOUS ZÉRO (trois pièces promises) et la précommande allumée : la fenêtre doit les
            // relire (interrupteur, date, plafond), compter les promises, et marquer la ligne d'un sablier.
            stock: { 'M-Noir': 4, 'G-Noir': -3, 'M-Bleu marine': 0, 'G-Bleu marine': 0 },
            precommande: { actif: true, date: '2026-12-12', max: 10 },
            // ⚠ Le VRAI nom du champ — « stockLoc » n'existe pas dans le
            // modèle produit, et un jeu d'essai qui l'emploierait cacherait
            // le défaut au lieu de l'exposer (vécu : les emplacements ne
            // s'affichaient jamais dans la fenêtre).
            warehouseLocations: { 'M-Noir': 'wh_0001' },
            additionalImages: { devant: IMAGE },
            // Une variante déjà générée : la case « Bleu marine » doit la
            // montrer (mode AUTO pour « robes »).
            colorVariants: { 'Bleu marine': { main: IMAGE } },
            variants: [
              { color: 'Noir', size: 'M', stock: 4, warehouseId: 'wh_0001', lowStockThreshold: 3 },
              // Une variante SOUS le seuil : c'est elle qui déclenche l'avertissement.
              { color: 'Noir', size: 'G', stock: 1, warehouseId: 'wh_0001', lowStockThreshold: 3 },
              // Une variante SANS entrepôt : la fenêtre doit la marquer en manque.
              { color: 'Bleu marine', size: 'P', stock: 2, warehouseId: '', lowStockThreshold: 3 },
            ],
            labels: ['lbl:bio'],
          },
        },
        'produit:sku': { ok: true, sku: 'ROB-0001', configure: true },
        'produit:nipExige': { ok: true, exige: false },
        'produit:nip': { ok: true, valide: true, exige: false },
        'photos:liste': {
          ok: true, session: true,
          photos: [{ id: 'ph_0001', code: 'PH-0001', nom: 'Robe noire, devant', src: IMAGE,
            rattacheA: 'Robe cintrée', codeProduit: 'ROB-0001', poids: 184320 }],
        },
        'produit:brouillonLire': { ok: true, brouillon: null },
        'produit:brouillonEcrire': { ok: true },
        'produit:brouillonJeter': { ok: true },
        // ⚠ La forme du journal : { entrees:[{ ts, par, changements:[{libelle,avant,apres}] }] }.
        // Les libellés BRUTS (`sg_0003`) sont volontaires : c'est ce que le site
        // envoie réellement aujourd'hui, et un jeu d'essai qui les embellirait
        // cacherait le défaut connu au lieu de l'exposer (tâche ouverte).
        'produit:changements': {
          ok: true,
          entrees: [
            { ts: 1770000000000, par: 'Brigitte Brousseau', changements: [
              { libelle: 'price', avant: '119.95', apres: '129.95' },
              { libelle: 'sizeGuideId', avant: '', apres: 'sg_0003' },
            ] },
          ],
        },
        // L ajustement propose d apres les retours (2026-10-07) : une tendance nette.
        'produit:ajustement': { ok: true, actuel: '', total: 4, petit: 3, grand: 0, seuil: 3, suggestion: 'petit' },
        'produit:historique': {
          ok: true,
          entrees: [
            { ts: 1770000000000, par: 'Brigitte Brousseau', changements: [
              { libelle: 'price', avant: '119.95', apres: '129.95' },
            ] },
            { ts: 1700000000000, par: 'Système', changements: [
              { libelle: 'active', avant: 'false', apres: 'true' },
            ] },
          ],
        },
        'produit:decrire': { ok: true, texte: 'Une coupe nette, un lainage souple.' },
        'produit:teinter': { ok: true, image: IMAGE, hex: '#1b2a4a' },
        'produit:couleurDetecter': { ok: true, nom: 'noir et blanc', parts: [], hex: 'linear-gradient(135deg,#1C1C1E 0% 50%,#F5F5F5 50% 100%)' },
        'produit:enregistrer': { ok: true, modifie: true },
        'verrou:prendre': VERROU,
        identite: IDENTITE,
      },
    },
    {
      // ⚠ LA BRANCHE MANUELLE ET LES FORMES HÉRITÉES : « chaussures » est en
      // couleursAuto:false (cases cliquables, pas de « Tout générer »), la
      // fiche porte une photo par couleur sous l'ANCIENNE clé « principale »
      // (1.40.1→1.43.0) et une vue sous une clé « libre » en mode angles —
      // les deux traductions de la reprise doivent tourner au chargement.
      nom: 'couleurs manuelles, formes héritées',
      id: 'p_0003',
      reponses: {
        'produit:contexte': _produitContexte(),
        'produit:lire': {
          ok: true,
          fiche: {
            id: 'p_0003', sku: 'CHA-0002', name: 'Escarpins de cuir',
            category: 'chaussures', price: 149.95, acquisitionCost: 61,
            weight: 0.6, active: true,
            image: IMAGE,
            sizes: ['36', '37'],
            colors: ['Noir', 'Ivoire'],
            additionalImages: { libre1: IMAGE },
            colorVariants: { 'Ivoire': { principale: IMAGE } },
          },
        },
        'produit:sku': { ok: true, sku: 'CHA-0002', configure: true },
        'produit:nipExige': { ok: true, exige: false },
        'produit:nip': { ok: true, valide: true, exige: false },
        'photos:liste': { ok: true, session: true, photos: [] },
        'produit:brouillonLire': { ok: true, brouillon: null },
        'produit:brouillonEcrire': { ok: true },
        'produit:brouillonJeter': { ok: true },
        'produit:changements': { ok: true, entrees: [] },
        'produit:historique': { ok: true, entrees: [] },
        'produit:decrire': { ok: true, texte: '' },
        'produit:teinter': { ok: false, motif: 'couleur_non_mappee',
          detail: '« Ivoire » n’a pas de teinte unie attribuée.' },
        'produit:enregistrer': { ok: true, modifie: true },
        'verrou:prendre': VERROU,
        identite: IDENTITE,
      },
    },
    {
      nom: 'fiche tenue par un collègue',
      id: 'p_0002',
      reponses: {
        'produit:contexte': _produitContexte(),
        'produit:lire': { ok: true, fiche: { id: 'p_0002', sku: 'HAU-0007', name: 'Chemisier de soie',
          category: 'hauts', price: 89.95, acquisitionCost: 31, weight: 0.2, active: true, variants: [], images: [] } },
        'produit:sku': { ok: true, sku: 'HAU-0007', configure: true },
        'produit:nipExige': { ok: true, exige: false },
        'photos:liste': { ok: true, session: true, photos: [] },
        'produit:brouillonLire': { ok: true, brouillon: null },
        'produit:changements': { ok: true, entrees: [] },
        'produit:historique': { ok: true, entrees: [] },
        // ⚠ LE VERROU REFUSÉ EST UN CAS NORMAL, pas une panne : deux personnes
        // ouvrent la même fiche tous les jours. La fenêtre doit le dire, nommer
        // qui tient la fiche, et ne pas laisser enregistrer.
        'verrou:prendre': { ok: true, obtenu: false, horsLigne: false, parQui: 'mdube' },
        identite: IDENTITE,
      },
    },
  ],

  /* ── INVENTAIRE (les quatre onglets) ───────────────────────────────────────
     Formes relevées dans `assets/js/pont.js` (`stockContexte`, `stockProduits`,
     `stockReappro`, `stockLire`, `stockEndommages`, `stockEntrepots`), pas
     inventées ici.

     ⚠ CE QUE CES CAS COUVRENT, ET POURQUOI CEUX-LÀ. La fenêtre s'ouvre sur
     l'onglet PRODUITS ; « onglet:… » l'ouvre sur un autre onglet, et un
     identifiant de produit ouvre la grille directement. Chaque onglet a donc
     son cas — sans quoi son dessin ne serait JAMAIS traversé au banc — et la
     grille garde ses deux cas d'origine (écriture, et lecture seule sans
     entrepôt). Les gestes (clics d'onglet, mode lot, édition d'entrepôt)
     restent hors de portée du banc : à éprouver à la main. */
  'inventaire.js': [
    {
      nom: 'liste des produits',
      id: '',
      reponses: {
        'stock:contexte': {
          ok: true, peutEcrire: true, seuilGeneral: 3, par: 'Brigitte Brousseau',
          entrepots: [
            { id: 'wh_0001', code: 'MTL-A', nom: 'Entrepôt principal' },
            { id: 'wh_0002', code: 'QC-B', nom: 'Boutique' },
          ],
        },
        // ⚠ Les deux BANDEAUX (sans SKU, quatre chiffres) et chaque PASTILLE
        // d'état ont leur ligne : rupture, à commander, sans SKU, vente finale,
        // pas en vente. En retirer une laisserait ce dessin-là dans l'ombre.
        'cabine:articles': { ok: true, prets: ["p_0001","p_0003","onglet:reappro","wh_0002","wh_0001","onglet:rabais"], sans: ["p_0002","p_0004","wh_0001","onglet:endommages","wh_0002","wh_0001"] },
        'stock:produits': {
          ok: true,
          stats: { total: 4, inventories: 3, sansSku: 1, rupture: 1, aCommander: 2, unites: 27 },
          pad6: { n: 2, avant: 'ROB-0001', apres: 'ROB-000001' },
          cats: [
            { cle: 'robes', nom: 'Robes', couleur: '#c084fc' },
            { cle: 'hauts', nom: 'Hauts', couleur: '#60a5fa' },
          ],
          peutEcrire: true, peutAjouter: true, peutSupprimer: true,
          total: 4, page: 0, pages: 1, parPage: 25,
          lignes: [
            { id: 'p_0001', sku: 'ROB-0001', nom: 'Robe cintrée', categorie: 'robes',
              categorieNom: 'Robes', couleurCat: '#c084fc', tailles: 4, couleurs: 2,
              unites: 14, basses: 2, enVente: true, venteFinale: false },
            { id: 'p_0002', sku: 'HAU-000012', nom: 'Chemisier de soie', categorie: 'hauts',
              categorieNom: 'Hauts', couleurCat: '#60a5fa', tailles: 3, couleurs: 1,
              unites: 0, basses: 0, enVente: false, venteFinale: false },
            { id: 'p_0003', sku: 'HAU-000013', nom: 'Cardigan côtelé', categorie: 'hauts',
              categorieNom: 'Hauts', couleurCat: '#60a5fa', tailles: 3, couleurs: 2,
              unites: 9, basses: 0, enVente: true, venteFinale: true },
            { id: 'p_0004', sku: '', nom: 'Foulard de laine', categorie: 'accessoires',
              categorieNom: 'Accessoires', couleurCat: '', tailles: 1, couleurs: 1,
              unites: 4, basses: 0, enVente: false, venteFinale: false },
          ],
        },
        'session:activite': { ok: true },
        identite: IDENTITE,
      },
    },
    {
      nom: 'liste de réachat',
      id: 'onglet:reappro',
      reponses: {
        'stock:contexte': {
          ok: true, peutEcrire: true, seuilGeneral: 3, par: 'Brigitte Brousseau',
          entrepots: [
            { id: 'wh_0001', code: 'MTL-A', nom: 'Entrepôt principal' },
            { id: 'wh_0002', code: 'QC-B', nom: 'Boutique' },
          ],
        },
        // ⚠ Déjà TRIÉ par urgence quand il vient du pont : une rupture d'abord,
        // puis le plus proche de la rupture en proportion de son seuil.
        'stock:reappro': { ok: true, lignes: [
          { produitId: 'p_0001', nom: 'Robe cintrée', cle: 'M-Noir', taille: 'M',
            couleur: 'Noir', qte: 0, seuil: 4, rupture: true, sku: 'ROB-000001-M-01' },
          { produitId: 'p_0002', nom: 'Chemisier de soie', cle: 'P-Ivoire', taille: 'P',
            couleur: 'Ivoire', qte: 2, seuil: 6, rupture: false, sku: '' },
        ] },
        'session:activite': { ok: true },
        identite: IDENTITE,
      },
    },
    {
      nom: 'produits endommagés',
      id: 'onglet:endommages',
      reponses: {
        'stock:contexte': {
          ok: true, peutEcrire: true, seuilGeneral: 3, par: 'Brigitte Brousseau',
          entrepots: [
            { id: 'wh_0001', code: 'MTL-A', nom: 'Entrepôt principal' },
            { id: 'wh_0002', code: 'QC-B', nom: 'Boutique' },
          ],
        },
        'stock:endommages': {
          ok: true, annees: [2026, 2025], totalQte: 3, totalValeur: 187.5,
          lignes: [
            { date: '2026-07-12T14:05:00Z', commande: 'SZ-100184', nom: 'Robe cintrée',
              qte: 2, prix: 62.5, raison: 'Couture déchirée au retour' },
            { date: '2026-03-02T10:00:00Z', commande: 'SZ-100122', nom: 'Cardigan côtelé',
              qte: 1, prix: 62.5, raison: 'Taché — non revendable' },
          ],
        },
        'session:activite': { ok: true },
        identite: IDENTITE,
      },
    },
    /* Le registre des ventes à rabais du comptoir (2026-10-04) : une ligne
       d'article à −25 % avec sa remarque, et une ligne « toute la vente ». */
    {
      nom: 'ventes à rabais',
      id: 'onglet:rabais',
      reponses: {
        'stock:contexte': {
          ok: true, peutEcrire: true, seuilGeneral: 3, par: 'Brigitte Brousseau',
          entrepots: [
            { id: 'wh_0001', code: 'MTL-A', nom: 'Entrepôt principal' },
          ],
        },
        'stock:rabaisComptoir': {
          ok: true, annees: [2026, 2025], totalRabais: 60.04, nbArticles: 1, nbVentes: 1,
          lignes: [
            { type: 'article', date: '2026-10-04T15:12:00Z', commande: 'SZ-100250', commandeId: 'ord_0003',
              facture: 'FAC-2026-0042', factureId: 'inv_0003', client: 'Marie Tremblay', courriel: 'marie@example.com',
              par: 'Brigitte Brousseau', paiement: 'terminal', statut: 'confirmed',
              produitId: 'p_0001', nom: 'Aurora', sku: 'ROB-0001-M-NOI', taille: 'M', couleur: 'Noir', qte: 1,
              prixOriginal: 129.95, prixVendu: 97.46, pct: 25, rabais: 32.49, remarque: 'Petit défaut' },
            { type: 'vente', date: '2026-10-04T15:12:00Z', commande: 'SZ-100250', commandeId: 'ord_0003',
              facture: 'FAC-2026-0042', factureId: 'inv_0003', client: 'Marie Tremblay', courriel: 'marie@example.com',
              par: 'Brigitte Brousseau', paiement: 'terminal', statut: 'confirmed',
              produitId: '', nom: '', sku: '', taille: '', couleur: '', qte: 3,
              prixOriginal: 0, prixVendu: 0, pct: 10, rabais: 27.55, remarque: 'Client fidèle' },
          ],
        },
        'session:activite': { ok: true },
        identite: IDENTITE,
      },
    },
    {
      nom: 'entrepôts',
      id: 'onglet:entrepots',
      reponses: {
        'stock:contexte': {
          ok: true, peutEcrire: true, seuilGeneral: 3, par: 'Brigitte Brousseau',
          entrepots: [
            { id: 'wh_0001', code: 'MTL-A', nom: 'Entrepôt principal' },
            { id: 'wh_0002', code: 'QC-B', nom: 'Boutique' },
          ],
        },
        // ⚠ Un emplacement UTILISÉ et un LIBRE : la corbeille du premier doit
        // porter l'avertissement, celle du second l'infobulle « Supprimer ».
        /* ⚠ FORME DU 2026-08-22 : deux niveaux (lieux + emplacements), plus le
           compte rendu de migration. Trois cas dans un seul jeu, et chacun
           dessine une branche différente :
           • `wh_0001` a un lieu AVEC adresse — la ligne montre les deux ;
           • `wh_0002` a un lieu SANS adresse — « — adresse à remplir — » ;
           • `wh_0003` n'a AUCUN lieu — « — sans lieu — », le cas d'un code que
             la migration a refusé de deviner. Sans lui, cette branche ne serait
             jamais dessinée et l'on ne saurait pas qu'elle tient. */
        'stock:entrepots': {
          ok: true, peutAjouter: true, peutEcrire: true, peutSupprimer: true,
          migre: { crees: ['Entrepot'], repartis: 2 },
          lieux: [
            { id: 'lieu_0001', nom: 'Entrepot', adresse: '120 rue Principale, Québec' },
            { id: 'lieu_0002', nom: 'Maison', adresse: '' },
          ],
          lignes: [
            { id: 'wh_0001', code: 'Entrepot - Casier 1 - Section L', reference: 'Rangée du fond',
              lieuId: 'lieu_0001', casier: 'Casier 1', section: 'Section L',
              lieuNom: 'Entrepot', adresse: '120 rue Principale, Québec', usage: 12 },
            { id: 'wh_0002', code: 'Maison - Casier 1 - Section A', reference: '',
              lieuId: 'lieu_0002', casier: 'Casier 1', section: 'Section A',
              lieuNom: 'Maison', adresse: '', usage: 0 },
            { id: 'wh_0003', code: 'Réserve', reference: '',
              lieuId: '', casier: 'Réserve', section: '', lieuNom: '', adresse: '', usage: 3 },
          ],
        },
        'session:activite': { ok: true },
        identite: IDENTITE,
      },
    },
    {
      nom: 'grille ouverte',
      id: 'p_0001',
      reponses: {
        'stock:contexte': {
          ok: true, peutEcrire: true, seuilGeneral: 3, par: 'Brigitte Brousseau',
          entrepots: [{ id: 'wh_0001', code: 'MTL-A', nom: 'Entrepôt principal' }],
        },
        // La grille s'ouvre par-dessus : l'onglet Produits charge derrière, et
        // cette réponse minimale suffit — c'est la GRILLE qu'on éprouve ici.
        'cabine:articles': { ok: true, prets: ["p_0001","p_0003"], sans: ["wh_0001"] },
        'stock:produits': {
          ok: true,
          stats: { total: 1, inventories: 1, sansSku: 0, rupture: 0, aCommander: 0, unites: 6 },
          pad6: { n: 0 }, cats: [], peutEcrire: true, peutAjouter: true, peutSupprimer: false,
          total: 0, page: 0, pages: 1, parPage: 25, lignes: [],
        },
        'stock:lire': {
          ok: true,
          produit: { id: 'p_0001', nom: 'Robe cintrée', sku: 'ROB-000001', seuilHerite: 4 },
          entrepots: [{ id: 'wh_0001', code: 'MTL-A', nom: 'Entrepôt principal' }],
          variantes: [
            // En stock, avec emplacement : la ligne doit se peindre en actif.
            { cle: 'M-Noir', taille: 'M', couleur: 'Noir', sku: 'ROB-000001-M-01',
              teinte: '#000000', qte: 6, seuil: '', entrepot: 'wh_0001' },
            // ⚠ EN STOCK SANS EMPLACEMENT : c'est le cas qui doit se peindre en
            // rouge et refuser l'enregistrement. Sans lui, le garde ne serait
            // jamais traversé par le contrôle.
            { cle: 'G-Noir', taille: 'G', couleur: 'Noir', sku: 'ROB-000001-G-01',
              teinte: '#000000', qte: 3, seuil: '2', entrepot: '' },
            // ⚠ UNE TEINTE EN DÉGRADÉ : `colorNameToHex` en rend pour les couleurs
            // composées, et la pastille doit alors s'arrondir en carré au lieu de
            // traiter la chaîne comme une couleur unie.
            { cle: 'M-Bicolore', taille: 'M', couleur: 'Bicolore', sku: 'ROB-000001-M-00',
              teinte: 'linear-gradient(90deg,#000 50%,#fff 50%)', qte: 0, seuil: '', entrepot: '' },
            // Sans code de variante : la colonne doit afficher un tiret et NE PAS
            // proposer le bouton d'étiquettes.
            { cle: 'TP-Ivoire', taille: 'TP', couleur: 'Ivoire', sku: '',
              teinte: '#f3ece1', qte: 0, seuil: '', entrepot: '' },
          ],
          base: { stock: { 'M-Noir': 6, 'G-Noir': 3 }, locs: { 'M-Noir': 'wh_0001' } },
        },
        'verrou:prendre': VERROU,
        'session:activite': { ok: true },
        identite: IDENTITE,
      },
    },
    {
      nom: 'lecture seule, sans entrepôt',
      id: 'p_0003',
      reponses: {
        // ⚠ Le droit de VOIR sans celui d'ÉCRIRE existe réellement : le bouton
        // doit se désarmer et le dire. Et sans aucun entrepôt configuré,
        // l'emplacement cesse d'être obligatoire — sinon plus rien ne
        // s'enregistrerait sur une boutique qui n'en a pas créé.
        'stock:contexte': { ok: true, peutEcrire: false, seuilGeneral: 3, par: 'Stagiaire', entrepots: [] },
        'cabine:articles': { ok: true, prets: ["p_0003","ord_0007","ord_0008","ord_0009"], sans: ["ord_0007","ord_0008","ord_0009"] },
        'stock:produits': {
          ok: true,
          stats: { total: 1, inventories: 0, sansSku: 1, rupture: 0, aCommander: 0, unites: 1 },
          pad6: { n: 0 }, cats: [], peutEcrire: false, peutAjouter: false, peutSupprimer: false,
          total: 0, page: 0, pages: 1, parPage: 25, lignes: [],
        },
        'stock:lire': {
          ok: true,
          produit: { id: 'p_0003', nom: 'Foulard de laine', sku: '', seuilHerite: 3 },
          entrepots: [],
          variantes: [
            { cle: 'U-Gris', taille: 'U', couleur: 'Gris', sku: '',
              teinte: '#9aa3ad', qte: 1, seuil: '', entrepot: '' },
          ],
          base: { stock: { 'U-Gris': 1 }, locs: {} },
        },
        'verrou:prendre': VERROU,
        'session:activite': { ok: true },
        identite: IDENTITE,
      },
    },
  ],

  /* ── EXPÉDITION ────────────────────────────────────────────────────────────
     Formes relevées dans `assets/js/pont.js` (`expeditionContexte`,
     `expeditionLire`), pas inventées ici.

     ⚠ TROIS CAS, ET CHACUN COUVRE UN CHEMIN QUE LES AUTRES NE PRENNENT PAS :
     une commande prête à étiqueter (le chemin normal) ; une commande qui a DÉJÀ
     son étiquette (l'avertissement « facturé une seconde fois » et les boutons
     d'aperçu/impression actifs) ; et une commande dont le transporteur n'est pas
     configuré, où le bouton qui dépense doit être DÉSARMÉ. C'est ce dernier cas
     qui compte le plus : un bouton actif qui échoue toujours fait chercher la
     panne chez le transporteur au lieu de la configuration. */
  'expedition.js': [
    {
      nom: 'prête à étiqueter',
      id: 'ord_0007',
      reponses: {
        'expedition:contexte': {
          ok: true, peutExpedier: true, dernier: 'postes-canada',
          transporteurs: [
            { cle: 'postes-canada', nom: 'Postes Canada', pret: true, services: [
              { cle: 'DOM.EP', libelle: '⚡ Colis accéléré (DOM.EP)' },
              { cle: 'DOM.RP', libelle: '📦 Colis régulier (DOM.RP)' },
            ] },
            { cle: 'fedex', nom: 'FedEx', pret: true, services: [
              { cle: 'FEDEX_GROUND', libelle: '📦 FedEx Ground' },
            ] },
            // Un transporteur NON configuré, sans service : la fenêtre doit le
            // dire et désarmer, pas offrir une liste vide.
            { cle: 'ups', nom: 'UPS', pret: false, services: [] },
          ],
        },
        'expedition:lire': {
          ok: true,
          /* Le client a choisi Postes Canada, Colis standard, à la caisse
             (2026-10-02) : la fenêtre le présélectionne et montre le coût coté. */
          commande: { id: 'ord_0007', numero: 'SZ-100207', statut: 'preparing',
            transporteur: 'postes-canada', service: 'DOM.RP', suivi: '', etiquetteLe: '', aUneEtiquette: false, articles: 3,
            choixClient: { transporteur: 'postes-canada', service: 'DOM.RP', nomService: 'Colis standard',
              prix: 23.0, coutReel: { reel: 20.0, facture: 23.0 } } },
          destinataire: { nom: 'Marie Tremblay', rue: '12 rue des Érables',
            ville: 'Québec', province: 'QC', codePostal: 'G1R 2B5', pays: 'CA', tel: '418 555-0142' },
          // ⚠ `estime: true` est le cas à éprouver : c'est le poids qui fixe le
          // prix de l'étiquette, et une estimation doit se voir.
          poids: { calcule: 1.24, estime: true, remboursements: 0 },
        },
        'verrou:prendre': VERROU,
        'session:activite': { ok: true },
        identite: IDENTITE,
      },
    },
    {
      nom: 'étiquette déjà créée',
      id: 'ord_0008',
      reponses: {
        'expedition:contexte': {
          ok: true, peutExpedier: true, dernier: 'fedex',
          transporteurs: [
            { cle: 'postes-canada', nom: 'Postes Canada', pret: true, services: [
              { cle: 'DOM.EP', libelle: '⚡ Colis accéléré (DOM.EP)' } ] },
            { cle: 'fedex', nom: 'FedEx', pret: true, services: [
              { cle: 'FEDEX_GROUND', libelle: '📦 FedEx Ground' } ] },
          ],
        },
        'expedition:lire': {
          ok: true,
          commande: { id: 'ord_0008', numero: 'SZ-100208', statut: 'preparing',
            transporteur: 'fedex', suivi: '794612345678',
            etiquetteLe: '2026-08-07T14:02:00.000Z', aUneEtiquette: true, articles: 1 },
          destinataire: { nom: 'Luc Gagnon', rue: '400 boul. René-Lévesque',
            ville: 'Montréal', province: 'QC', codePostal: 'H2Z 1V1', pays: 'CA', tel: '' },
          poids: { calcule: 0.42, estime: false, remboursements: 1 },
        },
        'verrou:prendre': VERROU,
        'session:activite': { ok: true },
        identite: IDENTITE,
      },
    },
    {
      nom: 'lecture seule, adresse incomplète',
      id: 'ord_0009',
      reponses: {
        // ⚠ Le droit de VOIR sans celui d'EXPÉDIER existe réellement.
        'expedition:contexte': {
          ok: true, peutExpedier: false, dernier: 'ups',
          transporteurs: [{ cle: 'ups', nom: 'UPS', pret: false, services: [] }],
        },
        'expedition:lire': {
          ok: true,
          commande: { id: 'ord_0009', numero: 'SZ-100209', statut: 'paid',
            transporteur: '', suivi: '', etiquetteLe: '', aUneEtiquette: false, articles: 2 },
          // ⚠ SANS CODE POSTAL : aucun transporteur n'accepterait l'envoi, et la
          // fenêtre doit le dire AVANT qu'on presse un bouton facturé.
          destinataire: { nom: 'Client sans adresse', rue: '', ville: '',
            province: '', codePostal: '', pays: 'CA', tel: '' },
          poids: { calcule: 0, estime: true, remboursements: 0 },
        },
        'verrou:prendre': VERROU,
        'session:activite': { ok: true },
        identite: IDENTITE,
      },
    },
  ],

  /* ── LES DEUX LISTES ───────────────────────────────────────────────────────
     ⚠ LE MÊME FICHIER SERT LES DEUX VUES, et le contrôle doit donc les éprouver
     TOUTES LES DEUX : la fabrique reçoit 'commandes' ou 'expeditions', et les
     deux ne dessinent pas les mêmes colonnes (articles d'un côté, numéro de
     suivi de l'autre), ni les mêmes jetons de statut, ni les mêmes boutons.
     N'en éprouver qu'une laisserait la moitié du fichier dans l'ombre.
     ⚠ `id` porte ici le MODE, pas un identifiant de fiche : c'est ce que la
     fabrique `pageCommandes(mode)` attend. */
  /* ── FACTURE ────────────────────────────────────────────────────────────────
     Le document arrive PRÊT du site (facture:lire) : la fenêtre n'a qu'à le
     poser sur son papier. Le jeu porte un document minimal mais REEL dans sa
     forme (classes .invoice-*), et un style non vide. */
  'facture.js': [
    {
      nom: 'facture payée',
      id: 'inv_0001',
      reponses: {
        'facture:lire': {
          ok: true, numero: 'FAC-2026-0117',
          css: '.invoice-doc{background:#fff;padding:2rem}.invoice-status-banner.paid{background:#dcfce7;color:#166534}',
          html: '<div class="invoice-doc"><div class="invoice-status-banner paid">✓ PAYÉE</div>'
            + '<div class="invoice-header"><div class="invoice-logo">SANDRIZA</div>'
            + '<div class="invoice-meta"><div class="invoice-num">FAC-2026-0117</div></div></div>'
            + '<table class="invoice-table"><tbody><tr><td>Robe cintrée</td><td>M</td>'
            + '<td>Noir</td><td>2</td><td>89,99 $</td><td>179,98 $</td></tr></tbody></table>'
            + '<div class="invoice-totals"><div class="invoice-total-row grand">'
            + '<span>TOTAL</span><span>206,93 $</span></div></div></div>',
        },
        'session:activite': { ok: true },
        identite: IDENTITE,
      },
    },
  ],

  'commandes.js': [
    /* ⚠ LE DÉTAIL S'ÉPROUVE PAR « mode@identifiant » : le banc ne clique pas,
       et sans ce cas la vue détail (statut, remboursements, frais retenus,
       actions) ne serait JAMAIS traversée. Le jeu porte : des quantités
       remboursées (la mention « remb. »), deux taxes aux taux figés, des frais
       retenus PARTIELLEMENT remboursés (le badge « Partiel — … reste … »),
       et tous les droits pour que chaque bouton du pied se dessine. */
    {
      nom: 'détail d’une commande',
      id: 'commandes@ord_0007',
      reponses: {
        'commandes:contexte': {
          ok: true, peutEditer: true, peutExpedier: true,
          statuts: [
            { cle: 'pending', libelle: 'En attente' },
            { cle: 'confirmed', libelle: 'Confirmée' },
            { cle: 'preparing', libelle: 'En préparation' },
            { cle: 'verification', libelle: 'Vérification' },
            { cle: 'shipped', libelle: 'En livraison' },
            { cle: 'delivered', libelle: 'Livrée' },
            { cle: 'cancelled', libelle: 'Annulée' },
          ],
          annees: [2026],
        },
        'commandes:detail': {
          ok: true,
          commande: {
            id: 'ord_0007', numero: 'SZ-100207', statut: 'preparing',
            creeLe: '2026-08-05T14:00:00Z', livreLe: '', prioritaire: true,
            notes: 'Emballage cadeau demandé.',
            paiementSquare: 'PAY_abc123', afterpay: false, membre: true, aFacture: true,
            suivi: '', suiviStatut: '', suiviVerifieLe: '',
            client: { nom: 'Marie Tremblay', entreprise: '', courriel: 'marie@example.com', tel: '418 555-0142' },
            // ⚠ DEUX IDENTITÉS : `client` est le nom de LIVRAISON, `compte` le
            // profil auquel la commande est rattachée. Le jeu les fait DIFFÉRER
            // exprès — si le rendu confondait les deux, personne ne le verrait
            // sur un cas où les deux portent le même nom.
            compte: { id: 'u_0001', nom: 'Marie Tremblay', courriel: 'marie@example.com' },
            adresse: { rue: '12 rue des Érables', ville: 'Québec', province: 'QC', cp: 'G1R 2B5' },
          },
          articles: [
            { nom: 'Robe cintrée', taille: 'M', couleur: 'Noir', qte: 2, montant: 179.98, rembourseQte: 1 },
            { nom: 'Foulard de laine', taille: 'U', couleur: 'Gris', qte: 1, montant: 39.99, rembourseQte: 0 },
          ],
          totaux: {
            sousTotal: 219.97,
            taxes: [
              { nom: 'TPS', taux: 0.05, montant: 11.0 },
              { nom: 'TVQ', taux: 0.09975, montant: 21.94 },
            ],
            livraison: 12.99, prioritaire: 5.0, coupon: 10.0, total: 260.9,
          },
          remboursements: {
            lignes: [
              { numero: 'RMB-0001', date: '2026-08-06T10:00:00Z', type: 'Moyen original',
                montant: 89.99, fraisRetenus: 2.75 },
              { numero: 'RMB-0002', date: '2026-08-06T15:00:00Z', type: 'Frais de service',
                montant: 1.0, fraisRetenus: 0 },
            ],
            total: 90.99, complet: false,
            fraisRetenus: 2.75, fraisRembourses: 1.0, fraisRestants: 1.75,
          },
          statuts: [
            { cle: 'pending', libelle: 'En attente' },
            { cle: 'confirmed', libelle: 'Confirmée' },
            { cle: 'preparing', libelle: 'En préparation' },
            { cle: 'verification', libelle: 'Vérification' },
            { cle: 'shipped', libelle: 'En livraison' },
            { cle: 'delivered', libelle: 'Livrée' },
            { cle: 'cancelled', libelle: 'Annulée' },
          ],
          droits: { statut: true, supprimer: true, rembourser: true, frais: true, bon: true, lier: true },
        },
        'verrou:prendre': VERROU,
        'session:activite': { ok: true },
        identite: IDENTITE,
      },
    },
    /* ⚠ ÉCRAN DE RATTACHEMENT — atteint par le TROISIÈME segment « @lier ».
       Le banc ne clique pas : sans cet identifiant d'ouverture, la seule
       surface de cette fenêtre qui ÉCRIVE resterait hors de tout contrôle.
       Le jeu porte une commande liée à un compte (donc le bouton « Détacher »
       se dessine) et deux résultats de recherche. */
    {
      nom: 'rattacher la commande à un client',
      id: 'commandes@ord_0007@lier',
      reponses: {
        'commandes:contexte': {
          ok: true, peutEditer: true, peutExpedier: true,
          statuts: [{ cle: 'preparing', libelle: 'En préparation' }], annees: [2026],
        },
        'commandes:detail': {
          ok: true,
          commande: {
            id: 'ord_0007', numero: 'SZ-100207', statut: 'preparing',
            creeLe: '2026-08-05T14:00:00Z', livreLe: '', prioritaire: false, notes: '',
            paiementSquare: 'PAY_abc123', afterpay: false, membre: true, aFacture: true,
            suivi: '', suiviStatut: '', suiviVerifieLe: '',
            client: { nom: 'Marie Tremblay', entreprise: '', courriel: 'marie@example.com', tel: '418 555-0142' },
            compte: { id: 'u_0001', nom: 'Marie Tremblay', courriel: 'marie@example.com' },
            adresse: { rue: '12 rue des Érables', ville: 'Québec', province: 'QC', cp: 'G1R 2B5' },
          },
          articles: [{ nom: 'Robe cintrée', taille: 'M', couleur: 'Noir', qte: 1, montant: 89.99, rembourseQte: 0 }],
          totaux: { sousTotal: 89.99, taxes: [{ nom: 'TPS', taux: 0.05, montant: 4.5 }],
            livraison: 0, prioritaire: 0, coupon: 0, total: 94.49 },
          remboursements: { lignes: [], total: 0, complet: false,
            fraisRetenus: 0, fraisRembourses: 0, fraisRestants: 0 },
          statuts: [{ cle: 'preparing', libelle: 'En préparation' }],
          droits: { statut: true, supprimer: false, rembourser: false, frais: false, bon: false, lier: true },
        },
        'commande:lierApercu': {
          ok: true, numero: 'SZ-100207',
          actuel: { id: 'u_0001', nom: 'Marie Tremblay', courriel: 'marie@example.com' },
        },
        'commande:lierChercher': {
          ok: true, clients: [
            { id: 'u_0002', nom: 'Bobby Brousseau', courriel: 'bbrousseau@example.com' },
            { id: 'u_0003', nom: 'Sophie Lavoie', courriel: 'sophie@example.com' },
          ],
        },
        'commande:lierEcrire': {
          ok: true, numero: 'SZ-100207', invite: false, nom: 'Bobby Brousseau',
          prenom: 'Bobby', courriel: 'bbrousseau@example.com', aFacture: true,
        },
        'verrou:prendre': VERROU,
        'session:activite': { ok: true },
        identite: IDENTITE,
      },
    },
    {
      nom: 'commandes en cours',
      id: 'commandes',
      reponses: {
        'commandes:contexte': {
          ok: true, peutEditer: true, peutExpedier: true,
          statuts: [
            { cle: 'pending', libelle: 'En attente' },
            { cle: 'confirmed', libelle: 'Confirmée' },
            { cle: 'preparing', libelle: 'En préparation' },
            { cle: 'verification', libelle: 'Vérification' },
            { cle: 'shipped', libelle: 'En livraison' },
            { cle: 'delivered', libelle: 'Livrée' },
            { cle: 'cancelled', libelle: 'Annulée' },
          ],
          annees: [2026, 2025],
        },
        'commandes:liste': {
          ok: true, mode: 'commandes', total: 2, page: 0, pages: 1, parPage: 20,
          // ⚠ Une ligne PRIORITAIRE et un compte non nul : sans eux, l'éclair et
          // le compte du bouton « Prioritaires » ne seraient jamais dessinés.
          prioritairesNonTraitees: 1,
          // Les tuiles de tête (refonte du 2026-09-25) : un compte AMBRE (en
          // attente) et une tuile qui filtre, sans quoi ni l'un ni l'autre ne
          // seraient dessinés.
          tuiles: { compteStatuts: { pending: 1, preparing: 1 }, etiquettesPretes: 1,
            valeurTotale: 216.91, nombre: 2 },
          lignes: [
            { id: 'ord_0011', numero: 'SZ-100211', prioritaire: true, date: '2026-08-06T15:20:00.000Z',
              client: 'Marie Tremblay', ville: 'Québec', total: 149.41, statut: 'preparing',
              transporteur: '', suivi: '', articles: 3,
              // ⚠ ÉTIQUETÉE MAIS PAS PARTIE : la ligne doit se teinter. C'est
              // l'état qui se perd le plus facilement, entre l'impression et le
              // dépôt au comptoir.
              aUneEtiquette: true },
            { id: 'ord_0012', numero: 'SZ-100212', date: '2026-08-07T09:02:00.000Z',
              client: 'Luc Gagnon', ville: '', total: 67.5, statut: 'pending',
              transporteur: '', suivi: '', articles: 1, aUneEtiquette: false },
          ],
        },
        'session:activite': { ok: true },
        identite: IDENTITE,
      },
    },
    {
      nom: 'expéditions',
      id: 'expeditions',
      reponses: {
        'commandes:contexte': {
          ok: true, peutEditer: true, peutExpedier: true,
          statuts: [
            { cle: 'shipped', libelle: 'En livraison' },
            { cle: 'delivered', libelle: 'Livrée' },
          ],
          annees: [2026],
        },
        'commandes:liste': {
          ok: true, mode: 'expeditions', total: 2, page: 0, pages: 1, parPage: 20,
          lignes: [
            { id: 'ord_0013', numero: 'SZ-100213', date: '2026-08-01T12:00:00.000Z',
              client: 'Anne Roy', ville: 'Lévis', total: 220, statut: 'shipped',
              transporteur: 'postes-canada', suivi: '1234567890123456', articles: 2,
              aUneEtiquette: true },
            // ⚠ EXPÉDIÉE SANS NUMÉRO : c'est un cas légitime (remise en main
            // propre, cueillette) et la colonne doit le DIRE, pas rester vide.
            { id: 'ord_0014', numero: 'SZ-100214', date: '2026-07-28T12:00:00.000Z',
              client: 'Paul Côté', ville: 'Montréal', total: 89.95, statut: 'delivered',
              transporteur: '', suivi: '', articles: 1, aUneEtiquette: false },
          ],
        },
        'session:activite': { ok: true },
        identite: IDENTITE,
      },
    },
    {
      nom: 'liste vide, lecture seule',
      id: 'commandes',
      reponses: {
        'commandes:contexte': {
          ok: true, peutEditer: false, peutExpedier: false,
          statuts: [{ cle: 'pending', libelle: 'En attente' }], annees: [],
        },
        'commandes:liste': { ok: true, mode: 'commandes', total: 0, page: 0, pages: 1,
          parPage: 20, lignes: [] },
        'session:activite': { ok: true },
        identite: IDENTITE,
      },
    },
  ],
  /* ── RETOUR ────────────────────────────────────────────────────────────────
     Formes relevées dans assets/js/pont.js (retourLire), pas inventées.
     ⚠ QUATRE CAS, chacun pour un chemin distinct : la photo absente (dossier non
     actionnable), l'approbation avec étiquette réelle déjà émise (avertissement
     « facturé une seconde fois » + boutons d'aperçu), le dossier REÇU (les trois
     étapes ouvertes, remboursement suggéré avec un 2 pour 1 réduit de moitié et
     un envoi HORS fenêtre — crédit seulement), et le litige en lecture seule. */
  'retour.js': (function(){
    const etiquette = {
      transporteurs: [
        { cle: 'postes-canada', nom: 'Postes Canada' },
        { cle: 'fedex', nom: 'FedEx' },
      ],
      cpPret: true,
      services: [
        { cle: 'DOM.EP', libelle: '⚡ Colis accéléré (DOM.EP)' },
        { cle: 'DOM.RP', libelle: '📦 Colis régulier (DOM.RP)' },
      ],
      poidsCalcule: 0.62,
    };
    const modeles = [
      'Remboursement émis avec succès. Merci de votre compréhension.',
      'Crédit boutique émis conformément à notre politique de retour.',
    ];
    const articles = [
      { productId: 'p_0001', nom: 'Robe cintrée', quantite: 1, prix: 129.95, taille: 'M', couleur: 'Noir' },
      { productId: 'p_0002', nom: 'Chemisier de soie', quantite: 1, prix: 89.95, taille: 'P', couleur: 'Ivoire' },
    ];
    const demandeBase = {
      id: 'ret_0001', commande: 'CMD-0002-22010', commandeId: 'ord_0002',
      client: 'Marie Tremblay', courriel: 'marie@example.com',
      creeLe: '2026-08-01T14:00:00.000Z', motif: 'Taille trop petite',
      description: 'La robe taille petit, je préfère un remboursement.',
      modeRemboursement: 'any', preference: 'credit', fraisPayesPar: 'customer',
      fauteMarchande: false, notes: '', noteRefus: '', photo: IMAGE,
      suivi: '', suiviTransporteur: '', aUneEtiquette: false, etiquetteReelle: false,
      aUnEnvoiCP: false,
      etiquetteTransporteur: '', etiquetteLe: '', litige: null,
      // (8.28.0) un échange contre une autre couleur, pièce réservée : la fenêtre doit le dire
      echange: { statut: 'held', taille: 'M', couleur: 'Bleu marine' },
    };
    return [
      {
        nom: 'photo manquante',
        id: 'ret_0001',
        reponses: {
          'retour:lire': { ok: true, archive: false, peutEcrire: true,
            demande: Object.assign({}, demandeBase, { statut: 'awaiting_photo', photo: '' }),
            articles, remboursement: null, etiquette, modeles },
          'verrou:prendre': VERROU,
          'session:activite': { ok: true },
        },
      },
      {
        nom: 'approuvée, étiquette réelle émise',
        id: 'ret_0001',
        reponses: {
          'retour:lire': { ok: true, archive: false, peutEcrire: true,
            demande: Object.assign({}, demandeBase, { statut: 'approved',
              aUneEtiquette: true, etiquetteReelle: true, aUnEnvoiCP: true,
              etiquetteTransporteur: 'postes-canada',
              etiquetteLe: '2026-08-02T10:00:00.000Z', suivi: '1234567890123456',
              suiviTransporteur: 'Postes Canada' }),
            articles,
            remboursement: { lignes: [
                { nom: 'Robe cintrée', base: 129.95, montant: 129.95, moitie: false },
                { nom: 'Chemisier de soie', base: 89.95, montant: 44.98, moitie: true } ],
              livraisonBase: 12.5, prioritaireExclu: 0,
              joursOuvrables: 6, joursFenetre: 15, dansFenetre: true, squareDisponible: true },
            etiquette, modeles },
          'verrou:prendre': VERROU,
          'session:activite': { ok: true },
        },
      },
      {
        nom: 'reçue — hors fenêtre, crédit seulement',
        id: 'ret_0002',
        reponses: {
          'retour:lire': { ok: true, archive: false, peutEcrire: true,
            demande: Object.assign({}, demandeBase, { id: 'ret_0002', statut: 'received',
              fauteMarchande: true }),
            articles,
            // ⚠ HORS fenêtre : le moyen original doit être DÉSARMÉ, crédit coché.
            remboursement: { lignes: [
                { nom: 'Robe cintrée', base: 129.95, montant: 129.95, moitie: false } ],
              livraisonBase: 12.5, prioritaireExclu: 8,
              joursOuvrables: 22, joursFenetre: 15, dansFenetre: false, squareDisponible: true },
            etiquette, modeles },
          'verrou:prendre': VERROU,
          'session:activite': { ok: true },
        },
      },
      /* LE CAS DU RECOURS (2026-08-20) : le PDF local a DISPARU, mais l'envoi
         vit toujours chez Postes Canada. C'est le seul moment ou le bouton
         << Reprendre l'etiquette >> est le dernier chemin — et c'est justement
         le moment ou il disparaitrait s'il etait range sous `aUneEtiquette`.
         D'ou le `exige` : le cas echoue si le bouton n'est pas dessine. */
      {
        nom: 'PDF perdu, envoi vivant chez Postes Canada',
        id: 'ret_0004',
        exige: ['id="btn-reprendre"'],
        reponses: {
          'retour:lire': { ok: true, archive: false, peutEcrire: true,
            demande: Object.assign({}, demandeBase, { id: 'ret_0004', statut: 'approved',
              aUneEtiquette: false, etiquetteReelle: false, aUnEnvoiCP: true,
              etiquetteTransporteur: 'postes-canada',
              etiquetteLe: '2026-08-02T10:00:00.000Z', suivi: '1234567890123456',
              suiviTransporteur: 'Postes Canada' }),
            articles, remboursement: null, etiquette, modeles },
          'verrou:prendre': VERROU,
          'session:activite': { ok: true },
        },
      },
      {
        nom: 'litige, lecture seule',
        id: 'ret_0003',
        reponses: {
          'retour:lire': { ok: true, archive: false, peutEcrire: false,
            demande: Object.assign({}, demandeBase, { id: 'ret_0003', statut: 'disputed',
              litige: { message: 'Le colis a été déposé au comptoir le 12.',
                preuve: IMAGE, recuLe: '2026-08-05T09:00:00.000Z' } }),
            articles, remboursement: null, etiquette, modeles },
          'verrou:prendre': { ok: true, obtenu: false, horsLigne: false, parQui: 'mdube' },
          'session:activite': { ok: true },
        },
      },
    ];
  })(),

  /* ── REMBOURSEMENT ─────────────────────────────────────────────────────────
     Formes relevées dans assets/js/pont.js (remboursementLire / Totaux).
     ⚠ TROIS CAS : remboursable avec Square (frais + NIP configuré — le chemin
     de l'argent complet), SANS Square (le moyen original doit être DÉSARMÉ,
     crédit seul), et déjà remboursée (aucun bouton, le constat seulement). */
  'remboursement.js': [
    {
      nom: 'remboursable, Square et NIP',
      id: 'ord_0002',
      reponses: {
        'remboursement:lire': { ok: true, numero: 'CMD-0002-22010', statut: 'shipped',
          complet: false, dejaRembourse: 44.98,
          articles: [
            { productId: 'p_0001', nom: 'Robe cintrée', taille: 'M', couleur: 'Noir', prix: 129.95, maxQty: 1 },
            { productId: 'p_0002', nom: 'Chemisier de soie', taille: 'P', couleur: 'Ivoire', prix: 89.95, maxQty: 2 },
          ],
          livraison: { cout: 12.5, prioritaire: false, nonExpediee: false },
          squareDisponible: true,
          frais: { commande: 6.42, baseHT: 232.4 },
          nipConfigure: true,
          taxes: [{ nom: 'TPS', taux: 0.05 }, { nom: 'TVQ', taux: 0.09975 }] },
        'remboursement:totaux': { ok: true, sousTotal: 129.95, livraison: 0,
          taxes: [{ nom: 'TPS', taux: 0.05, montant: 6.5 }, { nom: 'TVQ', taux: 0.09975, montant: 12.96 }],
          total: 149.41, frais: 3.59, net: 145.82, retenu: true, nbArticles: 1 },
        'remboursement:nip': { ok: true, valide: true, libre: false },
        'verrou:prendre': VERROU,
        'session:activite': { ok: true },
      },
    },
    {
      nom: 'sans Square — crédit seulement',
      id: 'ord_0005',
      reponses: {
        'remboursement:lire': { ok: true, numero: 'CMD-0005-31220', statut: 'confirmed',
          complet: false, dejaRembourse: 0,
          articles: [
            { productId: 'p_0003', nom: 'Foulard de laine', taille: '', couleur: '', prix: 34.95, maxQty: 1 },
          ],
          livraison: { cout: 0, prioritaire: false, nonExpediee: true },
          squareDisponible: false,
          frais: { commande: 1.28, baseHT: 34.95 },
          nipConfigure: false,
          taxes: [{ nom: 'TPS', taux: 0.05 }, { nom: 'TVQ', taux: 0.09975 }] },
        'remboursement:totaux': { ok: true, sousTotal: 34.95, livraison: 0,
          taxes: [{ nom: 'TPS', taux: 0.05, montant: 1.75 }, { nom: 'TVQ', taux: 0.09975, montant: 3.49 }],
          total: 40.19, frais: 0, net: 40.19, retenu: false, nbArticles: 1 },
        'verrou:prendre': VERROU,
        'session:activite': { ok: true },
      },
    },
    {
      nom: 'déjà entièrement remboursée',
      id: 'ord_0006',
      reponses: {
        'remboursement:lire': { ok: true, numero: 'CMD-0006-31555', statut: 'delivered',
          complet: true, dejaRembourse: 149.41, articles: [],
          livraison: { cout: 12.5, prioritaire: false, nonExpediee: false },
          squareDisponible: true,
          frais: { commande: 4.48, baseHT: 142.45 }, nipConfigure: false, taxes: [] },
        'verrou:prendre': VERROU,
        'session:activite': { ok: true },
      },
    },
  ],

  /* ── CLIENT ────────────────────────────────────────────────────────────────
     Formes relevées dans assets/js/pont.js (clientLire). Trois cas : actif
     complet (commandes + retours + purge impossible... non — actif), SUPPRIMÉ
     AVEC commandes (le bouton de purge ne doit PAS apparaître, la fiche doit
     dire pourquoi), et lecture seule. */
  'client.js': (function(){
    const base = {
      ok: true, peutEcrire: true, peutSupprimer: true,
      client: { id: 'u_0001', prenom: 'Marie', nom: 'Tremblay',
        courriel: 'marie@example.com', tel: '418 555-0142', langue: 'fr',
        actif: true, supprime: false, inscritLe: '2026-05-02T10:00:00.000Z', supprimeLe: '',
        adresse: { rue: '12 rue des Érables', ville: 'Québec', province: 'QC',
          codePostal: 'G1R 2B5', pays: 'Canada' } },
      stats: { commandes: 8, retours: 1, totalDepense: 1240.55 },
      dernieres: [
        { id: 'ord_0011', numero: 'SZ-100211', date: '2026-08-06T15:20:00.000Z', total: 149.41, statut: 'preparing' },
        { id: 'ord_0009', numero: 'SZ-100209', date: '2026-07-28T09:00:00.000Z', total: 89.95, statut: 'delivered' },
        // ⚠ Le site en envoie SIX (admin.js, orders.slice(0, 6)) : le jeu n en avait que deux.
        { id: 'ord_0007', numero: 'SZ-100207', date: '2026-07-11T13:40:00.000Z', total: 214.5, statut: 'delivered' },
        { id: 'ord_0005', numero: 'SZ-100205', date: '2026-06-22T10:05:00.000Z', total: 67.5, statut: 'delivered' },
        { id: 'ord_0004', numero: 'SZ-100204', date: '2026-06-02T18:30:00.000Z', total: 312.0, statut: 'cancelled' },
        { id: 'ord_0002', numero: 'SZ-100202', date: '2026-05-14T08:15:00.000Z', total: 129.95, statut: 'delivered' },
      ],
      provinces: ['QC','ON','BC','AB','MB','SK','NS','NB','NL','PE','NT','NU','YT'],
      purgeable: false,
      // La fiche enrichie (2026-10-27) : la FORME de `profil` (pont.js, clientLire).
      profil: { panierMoyen: 155.07, derniereCommande: '2026-08-06T15:20:00.000Z', derniereVisite: '2026-10-25T19:02:00.000Z', points: 420,
        tailles: [{ nom: 'M', n: 9 }, { nom: 'S', n: 3 }], categories: [{ nom: 'Robes', n: 6 }, { nom: 'Hauts', n: 4 }],
        articles: [{ nom: 'Robe cintrée', n: 3 }], note: 'Préfère l’emballage cadeau.' },
    };
    return [
      {
        nom: 'client actif',
        id: 'u_0001',
        reponses: {
          'client:lire': base,
          'verrou:prendre': VERROU,
          'session:activite': { ok: true },
        },
      },
      {
        nom: 'supprimé avec commandes — purge refusée',
        id: 'u_0002',
        reponses: {
          'client:lire': Object.assign({}, base, {
            client: Object.assign({}, base.client, { id: 'u_0002', prenom: 'Luc', nom: 'Gagnon',
              courriel: 'luc@example.com', actif: false, supprime: true,
              supprimeLe: '2026-08-01T12:00:00.000Z' }),
            // ⚠ purgeable: false AVEC des commandes : le bouton de purge ne doit
            // pas apparaître, et la fiche doit dire les 6 ans de conservation.
            stats: { commandes: 3, retours: 0, totalDepense: 402.1 },
            purgeable: false,
          }),
          'verrou:prendre': VERROU,
          'session:activite': { ok: true },
        },
      },
      {
        nom: 'lecture seule',
        id: 'u_0003',
        reponses: {
          'client:lire': Object.assign({}, base, {
            peutEcrire: false, peutSupprimer: false,
            client: Object.assign({}, base.client, { id: 'u_0003', prenom: 'Anne', nom: 'Roy',
              courriel: 'anne@example.com' }),
            stats: { commandes: 0, retours: 0, totalDepense: 0 },
            dernieres: [],
          }),
          'verrou:prendre': { ok: true, obtenu: false, horsLigne: false, parQui: 'mdube' },
          'session:activite': { ok: true },
        },
      },
    ];
  })(),

  /* ── PERSONNEL CONNECTÉ ────────────────────────────────────────────────────
     ⚠ ELLE N ÉTAIT ÉPROUVÉE PAR RIEN, et le garde-fou le disait à chaque
     passage (« exécution non éprouvée : presence.js »). C est la fenêtre qui
     lui refuse SA session depuis 4.72.0 : la seule dont le code de dessin
     n avait jamais été exécuté une fois.
     ⚠ LA PREMIÈRE LIGNE PORTE `moi: true` — c est le cas de son signalement, et
     c est aussi le seul chemin où `ligne()` prend sa branche « vous » au lieu
     des deux boutons. Sans lui, la moitié du rendu resterait inexécutée.
     ⚠ ET LE SECOND CAS EST UN REFUS `superadmin_required` : c est exactement ce
     que son écran affiche, donc le chemin du diagnostic — celui qu on lui
     demande de lire — doit s exécuter au moins une fois ici. */
  // ── MODE USAGE EXCLUSIF ────────────────────────────────────────────────────
  /* ══ LA CONFIRMATION DE DÉCONNEXION (#56) ═══════════════════════════════════
     ⚠ DEUX CAS, ET LE SECOND EST CELUI QU ON OUBLIE : la boîte doit s ouvrir
     MÊME SANS NOM. Elle reçoit « nom|role » du site ; le jour où cette chaîne
     arrive vide (session lue trop tôt, champ renommé), une boîte qui refuserait
     de se dessiner transformerait une confirmation en impossibilité de se
     déconnecter. Le cas nu le prouve. */
  'deconnexion.js': [
    {
      nom: 'la confirmation, avec le nom de la session',
      exige: ['id="oui"', 'id="non"', 'Voulez-vous vraiment vous déconnecter ?',
        'Bruno Brousseau'],
      id: 'Bruno Brousseau|superadmin',
      reponses: { identite: IDENTITE },
    },
    {
      nom: 'la confirmation, sans nom (session illisible)',
      /* ⚠ ON EXIGE LES DEUX BOUTONS, PAS LE NOM : c est justement son absence
         qu on éprouve ici. */
      exige: ['id="oui"', 'id="non"', 'Voulez-vous vraiment vous déconnecter ?'],
      id: '',
      reponses: { identite: IDENTITE },
    },
  ],

  /* ══ LE CODE AVANT D'EXPORTER (palier 2c, 2026-10-08) ═════════════════════════
     ⚠ Elle doit s'ouvrir MÊME SANS NOM DE FICHIER : un téléchargement dont le moteur
     ne donne pas le nom ne doit pas devenir une exportation impossible. */
  'code-export.js': [
    {
      nom: 'le code, avec le nom du fichier',
      exige: ['id="oui"', 'id="non"', 'id="code"', 'clients-2026-10.csv'],
      id: 'clients-2026-10.csv',
      reponses: { identite: IDENTITE },
    },
    {
      nom: 'le code, sans nom de fichier',
      exige: ['id="oui"', 'id="non"', 'id="code"'],
      id: '',
      reponses: { identite: IDENTITE },
    },
  ],

  'connexion.js': [
    {
      /* Le cas de tous les jours : personne n est memorise, pas de casse-tete,
         pas de maintenance. C est l ecran que 95 % des ouvertures montrent. */
      nom: 'la connexion, ecran nu',
      /* Les trois choses sans lesquelles ce n est plus un ecran de connexion.
         ⚠ ET LA QUATRIEME, AJOUTEE LE 2026-09-11 : le recours << mot de passe
         oublie >> doit sortir VOILE d une premiere ouverture. Sa demande : ne le
         montrer qu apres une erreur. Le voile se pose dans le gabarit, donc il
         s eprouve ICI ; le reste de la chaine (l etat, le devoilement, l appel
         dans la branche d echec) est garde par `banc-recours-oubli.js`, parce
         que cet executeur ne CLIQUE pas — ses addEventListener sont vides. */
      exige: ['id="sl-email"', 'id="sl-password"', 'Se connecter',
        'cx-centre cx-recours cx-voile'],
      /* ⚠ ON N EXIGE PAS ICI LA BARRE DE MENUS DE L ECRAN (.cx-barre), et c est
         une LIMITE, pas un oubli : elle est posee par appendChild sur le corps,
         et le faux document de cet executeur ne rend que les ecritures d ecran.
         Exiger une chose que l outil ne peut pas voir ferait echouer une fenetre
         saine. C est tools/essai-menu-connexion.js qui l eprouve, dans un vrai
         Electron, sur une fenetre reglee comme la vraie — et il compte les
         boutons. */
      id: '',
      reponses: {
        'connexion:contexte': { ok: true,
          theme: { bgFrom: '#191238', bgMid: '#2b2262', logoFrom: '#4f46e5',
            logoTo: '#7c3aed', titre: '#f5e6d0', sous: 'rgba(236,229,217,0.92)',
            sousTexte: 'Panneau d’administration', btnFrom: '#1a1207',
            btnTo: '#3d2810', btnTexte: '#f5e6d0' },
          marque: { nom: 'SANDRIZA', lettre: 'É', logo: '' },
          prefill: '', souvenir: false, captchaRequis: false, verrouille: false },
        'connexion:maintenance': { ok: true, actif: false, phrase: '' },
        identite: IDENTITE,
      },
    },
    {
      /* ⚠⚠ L ECRAN EN ANGLAIS, ET C EST LE SEUL CAS QUI PROUVE QUE LA TRADUCTION
         SORT VRAIMENT. `T(cle)` rend la CLE quand elle manque — et la cle est la
         phrase francaise. Un dictionnaire vide, une langue jamais lue, un T()
         oublie : dans les trois cas l ecran s affiche NORMALEMENT en francais, et
         tous les autres cas restent verts. Sans ce cas-ci, la moitie anglaise du
         travail ne serait eprouvee par rien.
         ⚠ `banc-langue-connexion.js` verifie que chaque cle a sa traduction ; lui
         ne peut pas verifier que la langue est LUE et APPLIQUEE. Les deux sont
         necessaires, et aucun ne remplace l autre. */
      nom: 'la connexion, en anglais',
      exige: ['Secure sign-in', 'Authorized staff only', 'Sign in', 'Forgot your password?'],
      id: '',
      reponses: {
        __langue: 'en',
        'connexion:contexte': { ok: true,
          theme: { bgFrom: '#191238', bgMid: '#2b2262', logoFrom: '#4f46e5',
            logoTo: '#7c3aed', titre: '#f5e6d0', sous: 'rgba(236,229,217,0.92)',
            sousTexte: 'Panneau d’administration', /* staff.js : le site envoie le français, même en anglais */ btnFrom: '#1a1207',
            btnTo: '#3d2810', btnTexte: '#f5e6d0' },
          marque: { nom: 'SANDRIZA', lettre: 'S', logo: '' },
          prefill: '', souvenir: false, captchaRequis: false, verrouille: false },
        'connexion:maintenance': { ok: true, actif: false, phrase: '' },
        identite: IDENTITE,
      },
    },
    {
      /* ⚠ LE NOM MEMORISE ET LE CASSE-TETE DANS LE MEME CAS, A DESSEIN : c est
         la seule facon d executer `captchaPoser` ET la branche de focus qui va
         directement au mot de passe. Avec le cas nu seul, les deux cents lignes
         du casse-tete (canvas, piece decoupee, glissiere) ne seraient JAMAIS
         dessinees — et une erreur dedans ne se verrait qu au troisieme echec de
         connexion d un vrai utilisateur. */
      nom: 'nom memorise + casse-tete exige (3e essai)',
      /* ⚠⚠ `exige` PARCE QUE LE CAS ETAIT VERT SANS LUI. Panne provoquee le
         2026-09-10 : en remplacant `if (CTX.captchaRequis...)` par
         `if (false)`, le casse-tete n etait plus dessine du tout — 11 ecritures
         devenaient 10 — et le banc passait. Un cas qui ne distingue pas la
         version saine de la version cassee ne prouve rien. Les deux ancres
         ci-dessous sont la glissiere et la toile : sans elles, pas de
         casse-tete. */
      exige: ['id="cap-track"', 'id="cap-bg"'],
      id: '',
      reponses: {
        'connexion:contexte': { ok: true,
          theme: { bgFrom: '#191238', bgMid: '#2b2262', logoFrom: '#4f46e5',
            logoTo: '#7c3aed', titre: '#f5e6d0', sous: 'rgba(236,229,217,0.92)',
            sousTexte: 'Panneau d’administration', btnFrom: '#1a1207',
            btnTo: '#3d2810', btnTexte: '#f5e6d0' },
          marque: { nom: 'SANDRIZA', lettre: 'É', logo: '' },
          prefill: 'bbrousseau', souvenir: true, captchaRequis: true, verrouille: false },
        'connexion:maintenance': { ok: true, actif: false, phrase: '' },
        'connexion:captcha': { ok: true, requis: true, verrouille: false },
        identite: IDENTITE,
      },
    },
    {
      /* ⚠ LA MAINTENANCE ACTIVE : c est ce cas-la qui dessine la banniere ET
         rend le raccourci Ctrl + Maj + 0 vivant. Sans lui, `maintPeindre` et
         `nipOuvrir` ne s executeraient jamais — et c est precisement le couple
         qui a du etre corrige deux fois (5.7.0 : banniere lue une fois, porte
         devant un mur). */
      nom: 'maintenance en cours — banniere et NIP vivants',
      /* ⚠ MEME RAISON. `maintPeindre` pourrait cesser d ecrire sans qu une
         seule exception ne soit levee : l ecran de connexion resterait
         parfaitement fonctionnel, simplement muet sur la maintenance — et
         personne ne saurait pourquoi il ne peut pas entrer. C est le defaut de
         la 5.7.0, dans l autre sens. */
      exige: ['admlogin-maint', 'Maintenance en cours'],
      id: '',
      reponses: {
        'connexion:contexte': { ok: true,
          theme: { bgFrom: '#191238', bgMid: '#2b2262', logoFrom: '#4f46e5',
            logoTo: '#7c3aed', titre: '#f5e6d0', sous: 'rgba(236,229,217,0.92)',
            sousTexte: 'Panneau d’administration', btnFrom: '#1a1207',
            btnTo: '#3d2810', btnTexte: '#f5e6d0' },
          marque: { nom: 'SANDRIZA', lettre: 'É', logo: '' },
          prefill: '', souvenir: false, captchaRequis: false, verrouille: false },
        'connexion:maintenance': { ok: true, actif: true,
          phrase: 'Une maintenance est en cours : l’application ne sera pas disponible'
            + ' entre jeudi le 10 septembre à 20h00 et jeudi le 10 septembre à 22h00.' },
        'connexion:nip': { ok: false, motif: 'refus', restant: 4,
          message: 'NIP refusé. Il reste 4 tentatives.' },
        identite: IDENTITE,
      },
    },
    {
      /* ⚠⚠ LE CAS OU LA PAGE NE REPOND PAS, ET C EST LE PLUS IMPORTANT DES
         QUATRE. Une fenetre de connexion qui refuserait de s afficher parce
         qu elle n a pas pu lire la couleur d un halo serait une panne bien pire
         que celle qu elle evite : il n y aurait plus AUCUN moyen d entrer. Ce
         cas prouve que les valeurs de repli (`REPLI`) dessinent un ecran
         complet et utilisable.
         ⚠ Il prouve aussi que `szDire` parle : c est ici que la ligne de
         message affiche << Decor par defaut >>, et c est l ancre `#msg` que le
         verificateur exigeait — sans elle la fenetre etait MUETTE. */
      nom: 'refus du contexte — le decor de repli doit suffire',
      /* ⚠ ON EXIGE LE PANNEAU DE MARQUE ET LE FORMULAIRE : un repli qui
         dessinerait une page blanche << sans lever >> serait vert, et il n y
         aurait plus aucun moyen d entrer. */
      exige: ['admlogin-brand', 'id="sl-password"', 'SANDRIZA'],
      id: '',
      reponses: {
        'connexion:contexte': { ok: false, motif: 'indisponible' },
        'connexion:maintenance': { ok: false, motif: 'panne' },
        identite: IDENTITE,
      },
    },
    {
      /* ⚠⚠ CINQ CAS DE PLUS, ET C EST UN TROU QUI ETAIT LA DEPUIS 5.9.0. Le
         harnais CHARGE la page, il ne CLIQUE pas : les quatre cas d origine
         dessinaient donc tous le meme ecran de connexion, et le code a six
         chiffres — pourtant porte en 5.9.0 — n a JAMAIS ete execute une seule
         fois. C est exactement ce qui a laisse passer un `dire()` inexistant
         dans la fenetre du mode exclusif : compile, jamais joue.
         ⚠ L ecran de depart (`id`) est ce qui rend ces cas possibles. Voir le
         commentaire de `pageConnexion(depart)`. */
      nom: 'le code a six chiffres',
      id: 'mfa',
      exige: ['id="sl-mfa-code"', 'Temps restant'],
      reponses: {
        'connexion:contexte': { ok: true,
          theme: { bgFrom: '#191238', bgMid: '#2b2262', logoFrom: '#4f46e5',
            logoTo: '#7c3aed', titre: '#f5e6d0', sous: 'rgba(236,229,217,0.92)',
            sousTexte: 'Panneau d’administration', btnFrom: '#1a1207',
            btnTo: '#3d2810', btnTexte: '#f5e6d0' },
          marque: { nom: 'SANDRIZA', lettre: 'É', logo: '' },
          prefill: '', souvenir: false, captchaRequis: false, verrouille: false },
        'connexion:maintenance': { ok: true, actif: false, phrase: '' },
        'connexion:mfa': { ok: false, motif: 'refus', message: 'Code invalide.' },
        identite: IDENTITE,
      },
    },
    {
      /* ⚠⚠ CINQ CAS DE PLUS, ET C EST UN TROU QUI ETAIT LA DEPUIS 5.9.0. Le
         harnais CHARGE la page, il ne CLIQUE pas : les quatre cas d origine
         dessinaient donc tous le meme ecran de connexion, et le code a six
         chiffres — pourtant porte en 5.9.0 — n a JAMAIS ete execute une seule
         fois. C est exactement ce qui a laisse passer un `dire()` inexistant
         dans la fenetre du mode exclusif : compile, jamais joue.
         ⚠ L ecran de depart (`id`) est ce qui rend ces cas possibles. Voir le
         commentaire de `pageConnexion(depart)`. */
      nom: 'le code, OU la cle d identification',
      id: 'mfaCle',
      exige: ['id="sl-mfa-code"', 'id="sl-mfa-cle"'],
      reponses: {
        'connexion:contexte': { ok: true,
          theme: { bgFrom: '#191238', bgMid: '#2b2262', logoFrom: '#4f46e5',
            logoTo: '#7c3aed', titre: '#f5e6d0', sous: 'rgba(236,229,217,0.92)',
            sousTexte: 'Panneau d’administration', btnFrom: '#1a1207',
            btnTo: '#3d2810', btnTexte: '#f5e6d0' },
          marque: { nom: 'SANDRIZA', lettre: 'É', logo: '' },
          prefill: '', souvenir: false, captchaRequis: false, verrouille: false },
        'connexion:maintenance': { ok: true, actif: false, phrase: '' },
        'connexion:mfa': { ok: false, motif: 'refus', message: 'Code invalide.' },
        'connexion:cle': { ok: false, motif: 'annule', message: 'Opération annulée, ou délai dépassé.' },
        identite: IDENTITE,
      },
    },
    {
      /* ⚠⚠ CINQ CAS DE PLUS, ET C EST UN TROU QUI ETAIT LA DEPUIS 5.9.0. Le
         harnais CHARGE la page, il ne CLIQUE pas : les quatre cas d origine
         dessinaient donc tous le meme ecran de connexion, et le code a six
         chiffres — pourtant porte en 5.9.0 — n a JAMAIS ete execute une seule
         fois. C est exactement ce qui a laisse passer un `dire()` inexistant
         dans la fenetre du mode exclusif : compile, jamais joue.
         ⚠ L ecran de depart (`id`) est ce qui rend ces cas possibles. Voir le
         commentaire de `pageConnexion(depart)`. */
      nom: 'la proposition de cle, apres le code',
      id: 'cle',
      exige: ['id="sl-cle-oui"', 'id="sl-cle-non"'],
      reponses: {
        'connexion:contexte': { ok: true,
          theme: { bgFrom: '#191238', bgMid: '#2b2262', logoFrom: '#4f46e5',
            logoTo: '#7c3aed', titre: '#f5e6d0', sous: 'rgba(236,229,217,0.92)',
            sousTexte: 'Panneau d’administration', btnFrom: '#1a1207',
            btnTo: '#3d2810', btnTexte: '#f5e6d0' },
          marque: { nom: 'SANDRIZA', lettre: 'É', logo: '' },
          prefill: '', souvenir: false, captchaRequis: false, verrouille: false },
        'connexion:maintenance': { ok: true, actif: false, phrase: '' },
        'connexion:cleAjouter': { ok: false, motif: 'annule', message: 'Opération annulée, ou délai dépassé.' },
        'connexion:cleDecliner': { ok: true },
        'connexion:ouvrir': { ok: true },
        identite: IDENTITE,
      },
    },
    {
      /* 2026-09-30 — le nom retenu a une cle sur ce poste : le mot de passe se
         REPLIE et le bouton dit << Se connecter avec ma cle >>. Refusee, elle
         ramene le champ (connexion:cleEntrer rend motDePasse). */
      nom: 'nom retenu avec une cle : sans mot de passe',
      id: '',
      exige: ['id="sl-accueil"', 'id="sl-bonjour"', 'id="sl-compte"', 'id="sl-changer"', 'id="sl-nom-bloc"', 'id="sl-mdp-bloc"', 'id="sl-bascule"'],
      reponses: {
        'connexion:contexte': { ok: true,
          theme: { bgFrom: '#191238', bgMid: '#2b2262', logoFrom: '#4f46e5',
            logoTo: '#7c3aed', titre: '#f5e6d0', sous: 'rgba(236,229,217,0.92)',
            sousTexte: 'Panneau d’administration', btnFrom: '#1a1207',
            btnTo: '#3d2810', btnTexte: '#f5e6d0' },
          marque: { nom: 'SANDRIZA', lettre: 'É', logo: '' },
          prefill: 'bob', souvenir: true, captchaRequis: false, verrouille: false, cle: true },
        'connexion:maintenance': { ok: true, actif: false, phrase: '' },
        'connexion:captcha': { ok: true, requis: false, verrouille: false, cle: true },
        'connexion:cleEntrer': { ok: false, motif: 'cleAnnule', motDePasse: true, ton: 'sombre',
          message: 'Opération annulée, ou délai dépassé. Vous pouvez aussi entrer votre mot de passe.' },
        identite: IDENTITE,
      },
    },
    {
      /* ⚠ LA CLE MANUELLE EST EXIGEE, PAS LE QR : le QR vient d un service
         externe et ne se dessine pas dans le harnais, alors qu il vaut mieux
         garantir la voie qui marche HORS RESEAU — celle qui ne fait pas sortir
         le secret du poste. */
      nom: 'configuration du code a six chiffres',
      id: 'mfaConfig',
      exige: ['id="wz-cle"', 'id="wz-code"', 'ne quitte pas ce poste'],
      reponses: {
        'connexion:contexte': { ok: true,
          theme: { bgFrom: '#191238', bgMid: '#2b2262', logoFrom: '#4f46e5',
            logoTo: '#7c3aed', titre: '#f5e6d0', sous: 'rgba(236,229,217,0.92)',
            sousTexte: 'Panneau d’administration', btnFrom: '#1a1207',
            btnTo: '#3d2810', btnTexte: '#f5e6d0' },
          marque: { nom: 'SANDRIZA', lettre: 'É', logo: '' },
          prefill: '', souvenir: false, captchaRequis: false, verrouille: false },
        'connexion:maintenance': { ok: true, actif: false, phrase: '' },
        'connexion:mfaConfig': { ok: true, prenom: 'Bruno',
          secret: 'JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP',
          secretGroupe: 'JBSW Y3DP EHPK 3PXP JBSW Y3DP EHPK 3PXP',
          /* ⚠ UN VRAI FRAGMENT DE SVG, pas une adresse : depuis le 2026-09-11 le
             code QR est DESSINE sur le poste et voyage par le pont. Un jeu qui
             enverrait encore une URL laisserait la case vide sans le dire. */
          qrSvg: '<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 33 33\"><rect width=\"33\" height=\"33\" fill=\"#fff\"/><path d=\"M4 4h7v1h-7z\" fill=\"#000\"/></svg>',
        },
        'connexion:mfaConfigConfirmer': { ok: false, motif: 'refus', message: 'Code invalide.' },
        identite: IDENTITE,
      },
    },
    {
      /* ⚠ LES EXIGENCES DE MOT DE PASSE VIENNENT DE LA POLITIQUE : ce cas en
         donne quatre pour que la liste de pastilles soit reellement dessinee.
         Avec une liste vide, la branche qui les affiche ne s executerait pas. */
      nom: 'mot de passe impose',
      id: 'mdp',
      exige: ['id="pc-pw1"', 'id="pc-pw2"', 'Au moins 12 caractères'],
      reponses: {
        'connexion:contexte': { ok: true,
          theme: { bgFrom: '#191238', bgMid: '#2b2262', logoFrom: '#4f46e5',
            logoTo: '#7c3aed', titre: '#f5e6d0', sous: 'rgba(236,229,217,0.92)',
            sousTexte: 'Panneau d’administration', btnFrom: '#1a1207',
            btnTo: '#3d2810', btnTexte: '#f5e6d0' },
          marque: { nom: 'SANDRIZA', lettre: 'É', logo: '' },
          prefill: '', souvenir: false, captchaRequis: false, verrouille: false },
        'connexion:maintenance': { ok: true, actif: false, phrase: '' },
        'connexion:mdpDonnees': { ok: true, prenom: 'Bruno',
          exigences: ['Au moins 12 caractères', '1 majuscule', '1 chiffre', '1 caractère spécial'] },
        'connexion:mdpEcrire': { ok: false, motif: 'discordance',
          message: 'Les mots de passe ne correspondent pas.' },
        identite: IDENTITE,
      },
    },
    {
      /* ⚠ DEUX LISTES ET LEUR EXCLUSION MUTUELLE : le cas fournit de VRAIES
         questions, sinon `opts()` boucle sur un tableau vide et les deux
         <select> paraissent vides — l ecran serait vert et inutilisable. */
      nom: 'questions de securite',
      id: 'questions',
      exige: ['id="sq-q1"', 'id="sq-q2"', 'Quel est le nom'],
      reponses: {
        'connexion:contexte': { ok: true,
          theme: { bgFrom: '#191238', bgMid: '#2b2262', logoFrom: '#4f46e5',
            logoTo: '#7c3aed', titre: '#f5e6d0', sous: 'rgba(236,229,217,0.92)',
            sousTexte: 'Panneau d’administration', btnFrom: '#1a1207',
            btnTo: '#3d2810', btnTexte: '#f5e6d0' },
          marque: { nom: 'SANDRIZA', lettre: 'É', logo: '' },
          prefill: '', souvenir: false, captchaRequis: false, verrouille: false },
        'connexion:maintenance': { ok: true, actif: false, phrase: '' },
        'connexion:questionsDonnees': { ok: true, prenom: 'Bruno',
          questions: ['Quel était le nom de votre premier animal de compagnie ?', /* recopiées de staff.js (SECURITY_QUESTIONS) */
            'Quel est le nom de jeune fille de votre mère ?',
            'Dans quelle ville êtes-vous né(e) ?',
            'Quelle était la marque de votre première voiture ?'] },
        'connexion:questionsEcrire': { ok: false, motif: 'memea',
          message: 'Les deux réponses doivent être différentes.' },
        identite: IDENTITE,
      },
    },
    {
      /* ⚠⚠ UN ASSISTANT DONT L AMORCE A EXPIRE, ET C EST LE CAS QU ON OUBLIE.
         Les trois assistants gardent leur amorce dans sessionStorage ; passe le
         delai, le coeur rend `expire`. La fenetre doit alors REVENIR a la
         connexion en le disant — pas rester sur un ecran vide qui ne mene
         nulle part. */
      nom: 'assistant expire — retour a la connexion, en le disant',
      id: 'mfaConfig',
      exige: ['id="sl-password"', 'Session expirée'],
      reponses: {
        'connexion:contexte': { ok: true,
          theme: { bgFrom: '#191238', bgMid: '#2b2262', logoFrom: '#4f46e5',
            logoTo: '#7c3aed', titre: '#f5e6d0', sous: 'rgba(236,229,217,0.92)',
            sousTexte: 'Panneau d’administration', btnFrom: '#1a1207',
            btnTo: '#3d2810', btnTexte: '#f5e6d0' },
          marque: { nom: 'SANDRIZA', lettre: 'É', logo: '' },
          prefill: '', souvenir: false, captchaRequis: false, verrouille: false },
        'connexion:maintenance': { ok: true, actif: false, phrase: '' },
        'connexion:mfaConfig': { ok: false, motif: 'expire',
          message: 'Session expirée — reconnectez-vous.' },
        identite: IDENTITE,
      },
    },
  ],

  'maj.js': [
    {
      /* La proposition : la version est prête, on choisit. */
      nom: 'proposition — installer maintenant ou au redémarrage',
      id: 'proposition|5.11.0',
      exige: ['5.11.0', 'id="b-maintenant"', 'id="b-tard"', 'Au redémarrage'],
      reponses: { identite: IDENTITE },
    },
    {
      /* (2026-11-29) Le refus : ce qui est encore ouvert, et ses deux sorties (enregistrer et réessayer ; tout fermer). */
      nom: 'refus — éléments ouverts, deux sorties',
      id: 'bloque|5.11.0|' + encodeURIComponent(JSON.stringify([{ quoi: 'fenetre', nom: 'Produits' }, { quoi: 'donnees', nom: 'Coupons' }, { quoi: 'operation', nom: 'Vente, étiquette ou envoi en cours' }])),
      exige: ['Produits', 'Coupons', 'id="b-reessayer"', 'id="b-forcer"', 'Fermer sans enregistrer et installer'],
      reponses: { identite: IDENTITE },
    },
    {
      /* ⚠ LE DÉCOMPTE, ET C EST L ÉCRAN QU ON NE PEUT PAS SE PERMETTRE DE NE
         JAMAIS DESSINER : il n apparaît qu une fois par mise à jour, au pire
         moment, et il n a pas de bouton pour se rattraper. */
      nom: 'décompte — trente secondes avant le redémarrage forcé',
      id: 'compte|5.11.0|30',
      exige: ['id="anneau"', 'Redémarrage dans', 'id="b-vite"', '5.11.0'],
      reponses: { identite: IDENTITE },
    },
    {
      /* ⚠ UN ARGUMENT VIDE : la fenêtre doit retomber sur la proposition, pas
         rendre un écran nu. Une valeur fautive arrive tôt ou tard (registre
         appelé sans identifiant, clic de menu), et une fenêtre vide sur une
         mise à jour se lit comme « rien à installer ». */
      nom: 'argument vide — repli sur la proposition',
      id: '',
      exige: ['id="b-maintenant"'],
      reponses: { identite: IDENTITE },
    },
  ],

  'maintenance.js': [
    {
      /* Le cas ordinaire : le mode est éteint, la fenêtre montre le formulaire.
         C est celui-là qui porte le sélecteur de date — celui dont la première
         version, logée dans « Personnel connecté », se refermait toute seule. */
      nom: 'inactif — le formulaire',
      id: '',
      reponses: {
        'maintenance:etat': { ok: true, actif: false, debut: '', fin: '', message: '',
          moi: false, dureeMaxJ: 30, nipMin: 6, nipMax: 12, phrase: '' },
        'maintenance:ecrire': { ok: true, actif: true },
        identite: IDENTITE,
      },
    },
    {
      /* ⚠ `moi: false` À DESSEIN : le mode a été posé par quelqu un d autre, et
         cet écran porte alors un avertissement de plus — lever le mode d un
         collègue rouvre les connexions pendant qu il travaille peut-être dessus.
         Avec `moi: true` partout, cette phrase-là ne serait jamais dessinée. */
      nom: 'actif — posé par quelqu un d autre',
      id: '',
      reponses: {
        'maintenance:etat': { ok: true, actif: true,
          debut: '2026-09-09T22:00', fin: '2026-09-10T02:00',
          message: 'Mise à jour du système de facturation.',
          moi: false, dureeMaxJ: 30, nipMin: 6, nipMax: 12,
          phrase: 'Une maintenance est en cours : l’application ne sera pas disponible'
            + ' entre mercredi le 9 septembre à 22h00 et jeudi le 10 septembre à 02h00.'
            + ' Mise à jour du système de facturation.' },
        'maintenance:ecrire': { ok: true, actif: false },
        identite: IDENTITE,
      },
    },
    {
      /* Le refus du serveur. C est l écran qu on lira le jour où ça ne marche
         pas, donc le dernier qu on peut se permettre de ne jamais dessiner. */
      nom: 'refus : pas administrateur général',
      id: '',
      reponses: {
        'maintenance:etat': { ok: false, motif: 'superadmin_required', detail: 'HTTP 403' },
        identite: IDENTITE,
      },
    },
  ],

  /* Le GARDIEN (7.5.0) — trois cas : un compte verrouille (et le sien, qui ne
     se deverrouille pas d ici), le gardien ETEINT sans rien a montrer, le refus. */
  'gardien.js': (function(){
    var cfg = { actif: true, fenetreMin: 10,
      seuils: { finances: 10, inventaire: 20, clients: 10, photos: 40, donnees: 30, export: 40 },
      alerteTel: ['+14188580455'], alerteCourriel: ['drankforce@gmail.com'] };
    var etat = { ok: true, cfg: cfg,
      verrous: [
        { user_id: 'stf_0002', le: 1791460000, cat: 'finances', total: 11, detail: 'remove invoices', nom: 'Martin Dubé', courriel: 'martin@sandriza.com', moi: false },
        { user_id: 'stf_0001', le: 1791450000, cat: 'photos', total: 41, detail: '', nom: 'Brigitte Brousseau', courriel: '', moi: true }
      ],
      evenements: [
        { ts: 1791460000, user_id: 'stf_0002', cat: 'finances', n: 1, detail: 'remove invoices INV-1042', ip: '203.0.113.7', nom: 'Martin Dubé', courriel: 'martin@sandriza.com' },
        { ts: 1791459000, user_id: 'stf_9999', cat: 'donnees', n: 12, detail: 'config_list_remove coupons', ip: '', nom: '', courriel: '' }
      ],
      /* Le journal INVIOLABLE : une entree du serveur, une d un poste, et un
         RETRAIT du journal d acces — la ligne mise en avant. Une entree sans
         compte (tache planifiee) prend la branche du tiret. */
      corbeilleJours: 30,
      corbeille: [
        { id: 12, quand: 1791460050, source: 'invoices', rec_id: 'inv_88', libelle: 'FAC-2026-0412', user_id: 'stf_0002', nom: 'Martin Dubé', courriel: 'martin@sandriza.com' },
        { id: 11, quand: 1791459950, source: 'cfg:giftcards', rec_id: 'gc_3', libelle: '', user_id: '', nom: '', courriel: '' },
        { id: 10, quand: 1791459900, source: 'r2', rec_id: 'phototheque/2026/20261008_101500_a1b2c3d4e5.jpg', libelle: '20261008_101500_a1b2c3d4e5.jpg', user_id: 'stf_0002', nom: 'Martin Dubé', courriel: 'martin@sandriza.com' }
      ],
      journal: [
        { ts: 1791460100, user_id: 'stf_0002', type: 'securite', action: 'ENTRÉE RETIRÉE du journal d’accès (log_1) : Connexion', section: 'securite', ip: '203.0.113.7', src: 'retrait', nom: 'Martin Dubé', courriel: 'martin@sandriza.com' },
        { ts: 1791460000, user_id: 'stf_0001', type: 'login', action: 'Connexion réussie', section: null, ip: '198.51.100.4', src: 'poste', nom: 'Brigitte Brousseau', courriel: '' },
        { ts: 1791459900, user_id: '', type: 'securite', action: 'Tentative de tout effacer (clear_all) — refusée', section: 'securite', ip: '', src: 'serveur', nom: '', courriel: '' }
      ] };
    return [
      { nom: 'un compte verrouille', id: '', reponses: { identite: IDENTITE, 'gardien:etat': etat,
        'gardien:deverrouiller': { ok: true, cfg: cfg, verrous: [], evenements: [] },
        'gardien:regler': etat, 'gardien:panique': etat } },
      { nom: 'gardien eteint, rien a montrer', id: '', reponses: { identite: IDENTITE,
        'gardien:etat': { ok: true, cfg: Object.assign({}, cfg, { actif: false }), verrous: [], evenements: [] } } },
      { nom: 'refus (pas administrateur général)', id: '', reponses: { identite: IDENTITE, 'gardien:etat': { ok: false, motif: 'droit' } } }
    ];
  })(),

  'presence.js': [
    {
      nom: 'sessions ouvertes, dont la sienne',
      id: '',
      reponses: {
        'presence:liste': {
          ok: true, fraisSec: 120,
          sessions: [
            /* ⚠ `frais: true` ET `vuDepuisSec` PETIT vont ensemble : la pastille
               lit `frais`, la sous-ligne lit `vu`. Les dissocier dessinerait
               « a l ecran » au-dessus d une date de la semaine derniere. */
            { staffId: 'stf_0001', nom: 'Brigitte Brousseau', courriel: 'brigitte@sandriza.com',
              role: 'superadmin', roleLabel: 'Administrateur général', moi: true, frais: true, vuDepuisSec: 4,
              vu: '2026-09-09T14:32:11Z', depuis: '2026-09-09T08:02:00Z' },
            { staffId: 'stf_0002', nom: 'Martin Dubé', courriel: 'martin@sandriza.com',
              role: 'admin', roleLabel: 'Administrateur', moi: false, frais: true, vuDepuisSec: 31,
              vu: '2026-09-09T14:31:44Z', depuis: '2026-09-09T09:15:00Z' },
            /* Réduite dans la zone de notification : connectée, mais son dernier
               passage recule — le cas que la note de la fenêtre explique. */
            { staffId: 'stf_0003', nom: 'Claire Fortin', courriel: '',
              role: 'employe', roleLabel: 'Service à la clientèle', moi: false, frais: false, vuDepuisSec: 740,
              vu: '2026-09-09T14:20:03Z', depuis: '2026-09-09T13:58:00Z' },
            /* ⚠ JAMAIS VUE : `vu` vide prend la branche « pas encore vu », et un
               nom absent la branche du tiret. Deux valeurs que le serveur rend
               vraiment sur une session ouverte à la seconde même. */
            { staffId: 'stf_0004', nom: '', courriel: '', role: '', moi: false,
              frais: false, vuDepuisSec: 0, vu: '', depuis: '2026-09-09T14:33:00Z' },
          ],
        },
        'presence:deconnecter': { ok: true, nom: 'Martin Dubé' },
        'presence:message': { ok: true, nom: 'Martin Dubé' },
        identite: IDENTITE,
      },
    },
    {
      nom: 'refus : pas administrateur général',
      id: '',
      reponses: {
        'presence:liste': { ok: false, motif: 'superadmin_required',
          detail: 'HTTP 403', vu: { session: true, role: 'admin' } },
        identite: IDENTITE,
      },
    },
    {
      /* Personne de connecté : la liste vide a son propre texte, et le sous-titre
         change de forme (« personne n est connecte »). */
      nom: 'aucune session',
      id: '',
      reponses: {
        'presence:liste': { ok: true, fraisSec: 120, sessions: [] },
        identite: IDENTITE,
      },
    },
  ],


  // ── LE CADRE NATIF (barre de menus + zone d ancrage) ──────────────────────
  // ⚠⚠ DEUX CAS, ET LE SECOND EST CELUI QUI A COUTE UNE REGRESSION. Le cadre
  // recouvre la page du site, et la barre de menu est dessinee PAR LE SITE :
  // sans barre, il ne reste AUCUNE navigation (« je n ai plus mon menu »,
  // 2026-09-12). Le cas << les intitules n arrivent pas >> eprouve donc le
  // chemin exact de ce defaut — et il doit montrer une fenetre qui s ouvre
  // quand meme, pas une fenetre qui attend.
  'cadre.js': [
    {
      nom: 'la barre de menus et la zone d ancrage',
      reponses: {
        __menuLabels: ['Fichier', 'Ventes', 'Catalogue', 'Configuration', 'Affichage', 'Aide'],
        identite: IDENTITE,
      },
    },
    {
      // ⚠ Le modele vient de la page principale : il PEUT tarder. La fenetre
      // s ouvre sans barre, elle ne bloque pas — et elle redemande une fois.
      nom: 'les intitules du menu ne sont pas arrives',
      reponses: {
        __menuLabels: [],
        identite: IDENTITE,
      },
    },
  ],
};

// ⚠ LE CONTEXTE DU PRODUIT EST UNE FONCTION, PAS UNE CONSTANTE PARTAGÉE : chaque
// cas doit recevoir un objet NEUF. Une fenêtre qui trierait ou modifierait une de
// ces listes sur place contaminerait les cas suivants, et l'on chercherait
// longtemps pourquoi le troisième échoue alors que le premier passe.
function _produitContexte() {
  return {
    ok: true,
    // Les consignes d'entretien, telles que le site les envoie (assets/js/shop.js, relevées le
    // 2026-10-20) : sans elles, la carte « Composition et entretien » n'était dessinée par aucun banc.
    ...require('./donnees-entretien.json'),
    categories: [
      { cle: 'robes', libelle: 'Robes' },
      { cle: 'hauts', libelle: 'Hauts' },
      { cle: 'chaussures', libelle: 'Chaussures' },
    ],
    tailles: ['TP', 'P', 'M', 'G', 'TG'],
    // ⚠ UNE COULEUR EN DÉGRADÉ : `colorNameToHex` rend parfois un
    // `linear-gradient(...)` pour les teintes composées, et la fenêtre doit le
    // poser tel quel en fond au lieu de le traiter comme une couleur unie.
    couleurs: [
      { nom: 'Noir', hex: '#000000', code: '01' },
      { nom: 'Bleu marine', hex: '#1b2a4a', code: '02' },
      { nom: 'Ivoire', hex: '#f3ece1', code: '' },
      { nom: 'Bicolore', hex: 'linear-gradient(90deg,#000 50%,#fff 50%)', code: '' },
    ],
    guides: [{ id: 'sg_0003', nom: 'Robes — femmes' }],
    // ⚠ UN ENTREPÔT PORTE SON CODE, jamais son identifiant interne : la liste
    // proposait « wh_0001 », qui n'est affiché nulle part ailleurs.
    entrepots: [
      { id: 'wh_0001', nom: 'MTL — Entrepôt principal' },
      { id: 'wh_0002', nom: 'QC — Boutique' },
    ],
    fournisseurs: [{ id: 'sup_0001', nom: 'Atelier Rivière' }],
    etiquettes: [{ cle: 'lbl:bio', libelle: 'Coton biologique' }],
    // Les deux modes de photo, parce que la catégorie en décide : « standard »
    // = une série de vues sans couleur ; sinon des vues par angle.
    modesPhoto: { robes: 'angles', hauts: 'standard', chaussures: 'angles' },
    // ⚠ « hauts » ABSENT à dessein : une catégorie hors de cette carte est en
    // mode AUTO (absente = activée, la règle de l'éditeur du site).
    couleursAuto: { robes: true, chaussures: false },
    vuesAngles: ['devant', 'derriere', 'coteG', 'coteD', 'autres'],
    genres: [{ cle: 'femme', libelle: 'Femme' }, { cle: 'unisexe', libelle: 'Unisexe' }],
    groupesAge: [{ cle: 'adulte', libelle: 'Adulte' }],
    styles: [{ cle: 'chic', libelle: 'Chic' }, { cle: 'decontracte', libelle: 'Décontracté' }],
    seuilDefaut: 3,
    peutAjouter: true, peutModifier: true,
  };
}

/* ══════════════════════════════════════════════════════════════════════════
 * LES CAS DE REPRISE D'UNE SAISIE — DÉRIVÉS, ET NON RECOPIÉS
 * ══════════════════════════════════════════════════════════════════════════
 * ⚠⚠ CE QUI A ÉTÉ MESURÉ LE 2026-09-13, ET QUI A SURPRIS. Dix-huit fenêtres
 * branchent le mécanisme de brouillon. Sur les 367 cas de ce fichier, DEUX
 * répondaient à `brouillon:lire`, et la boîte de reprise n'était dessinée que
 * dans UNE fenêtre : `fournisseur.js`. Les dix-sept autres passaient au vert
 * sans que leur boîte existe.
 *
 * ⚠⚠⚠ ET LE COMMENTAIRE QUI GARDAIT CETTE ZONE ÉTAIT FAUX. Il affirmait que
 * `fournisseur.js` et `collection.js` étaient « les SEULES » à appeler
 * `szBrouillonProposer()` au chargement, donc les seules atteignables sans
 * simuler de clic. La mesure — donner un brouillon à chacun des 367 cas et
 * regarder lesquels dessinent la boîte — en compte HUIT :
 *   accueil · campagnes · collection · fidelisation · fournisseur ·
 *   incidents · pages · retour
 * Quatre fois plus. C'est cette phrase-là qui a gelé la couverture : elle
 * donnait une raison de ne pas chercher.
 * ➡ Une limite ÉCRITE dans un commentaire n'est pas une limite MESURÉE. Quand
 *   la mesure est à portée de main, c'est elle qui décide.
 *
 * ══ POURQUOI DÉRIVÉS PLUTÔT QUE RECOPIÉS ═══════════════════════════════════
 * Un cas de reprise, c'est un cas qui dessine DÉJÀ, plus une réponse de plus.
 * Recopier ses quarante lignes de réponses ferait huit paires de jumeaux qui
 * divergeraient au premier changement du site — et le jumeau périmé serait
 * celui qu'on ne relit jamais, puisqu'il passe. On part donc du cas d'origine,
 * NOMMÉ ici : s'il est renommé ou retiré, ce fichier LÈVE au chargement plutôt
 * que de perdre le cas en silence.
 *
 * ⚠ `exige` EST CE QUI REND CES CAS UTILES. Le défaut qu'ils comblent est
 * précisément une boîte qui NE SE DESSINE PAS sans rien casser : si
 * `szBrouillonProposer` ressortait un jour par `return false`, tout resterait
 * vert. On exige donc le TEXTE de la boîte, son libellé PROPRE à la fenêtre
 * (chacune écrit le sien), et « il y a 47 minutes » — qui vérifie en plus que
 * `ilYaMin` a été composé, sans quoi une durée affichée à vide passerait.
 *
 * ⚠ LES CHAMPS DU BROUILLON SONT CEUX DE LA FENÊTRE, relevés dans sa
 * configuration `szBrouillonBrancher` — pas inventés. Ils ne sont relus que si
 * l'on clique « Reprendre », geste que ce contrôle ne joue pas ; ils sont là
 * pour que le cas reste une DESCRIPTION juste du brouillon réel.
 */
const CAS_REPRISE = [
  {
    fichier: 'accueil.js', depuis: 'éditeur héro', quoi: 'Une modification de ce bloc',
    /* BR_HERO dans accueil.js : l'éditeur du héro ne garde que ces deux-là. */
    brouillon: { 'a-effect': 'fondu', 'a-interval': '6' },
  },
  {
    fichier: 'campagnes.js', depuis: 'formulaire — nouvelle campagne', quoi: 'Une saisie',
    /* brChampsForm() hors chaîne et hors segment, plus `_type`, `_bmode` et
       `_blocs` que la fenêtre ajoute elle-même dans `valeurs`. */
    brouillon: {
      'f-nom': 'Rentrée — laines',
      'f-suj': 'Les laines sont arrivées',
      'f-seg': 'seg_0001', 'f-canal': 'courriel', 'f-sms': '', 'f-html': '',
      _type: 'campagne', _bmode: 'blocs',
      _blocs: [{ type: 'heading', text: 'Les laines sont arrivées', size: 'h1', align: 'center', color: '#111111' }],
    },
  },
  {
    /* (2026-11-22) La règle se crée dans SA fenêtre, qui propose la reprise dès l'ouverture. */
    fichier: 'recommandations.js', depuis: 'fenêtre détachée — nouvelle règle', quoi: 'Une saisie',
    brouillon: { 'reg-nom': 'Accessoires tendance', 'reg-titre': 'Vous aimerez aussi', 'reg-sous': '', 'reg-max': '4' },
  },
  {
    fichier: 'collection.js', depuis: 'création', quoi: 'Une collection',
    brouillon: {
      'c-nom': 'Hiver — mailles', 'c-desc': 'Cachemire et alpaga.',
      'c-saison': 'hiver', 'c-annee': '2026', 'c-actif': true,
    },
  },
  {
    fichier: 'fidelisation.js', depuis: 'editeur de sondage', quoi: 'Un sondage',
    /* ⚠ CELLE-CI NE GARDE PAS DES CHAMPS MAIS SON MODÈLE : `valeurs` rend
       `{ _edit: … }`, une copie de l'objet en cours d'édition. Le brouillon
       doit donc avoir CETTE forme-là, pas une liste d'identifiants. */
    brouillon: {
      _edit: {
        id: '', nom: 'Après-achat — hiver', intro: 'Deux questions, trente secondes.',
        questions: [{ id: '', type: 'rating', libelle: 'Comment avez-vous trouvé la livraison ?', obligatoire: true, options: [] }],
      },
    },
  },
  {
    fichier: 'fournisseur.js', depuis: 'création', quoi: 'Une fiche de fournisseur',
    /* BR_CHAMPS de fournisseur.js, plus `_cats` que la fenêtre ajoute. */
    brouillon: {
      'f-nom': 'Tissages du Saguenay',
      'f-contact': 'Renée Bouchard',
      'f-courriel': 'renee@tissages-saguenay.ca',
      'f-tel': '418 555-0199',
      'f-web': '',
      'f-rue': '14 rue des Métiers',
      'f-ville': 'Chicoutimi',
      'f-prov': 'QC',
      'f-cp': 'G7H 1X2',
      'f-delai': '2-4 semaines',
      'f-actif': true,
      'f-notes': 'Devis reçu, à confirmer.',
      _cats: ['hauts'],
    },
  },
  {
    fichier: 'incidents.js', depuis: 'assistant — nouveau', quoi: 'Un incident',
    /* brIds() compose `f-` + la clé de chaque champ des étapes que le site
       rend : ce sont donc celles du jeu de réponses, pas une liste fixe. */
    brouillon: {
      'f-ref': 'INC-2026-004',
      'f-occurredAt': '2026-09-02',
      'f-knownAt': '2026-09-03',
      'f-incidentType': 'acces',
    },
  },
  {
    fichier: 'pages.js', depuis: 'page perso — nouvelle', quoi: 'Une page',
    /* BR_CHAMPS de pages.js, plus `cp-foot` déclaré à part dans `valeurs`. */
    brouillon: {
      'cp-title': 'Nos ateliers', 'cp-slug': 'nos-ateliers',
      'cp-sub': 'Où et comment nous cousons', 'cp-flabel': 'Ateliers',
      'cp-foot': '<p>Visites sur rendez-vous.</p>',
    },
  },
  {
    /* ⚠⚠ L ÉDITEUR VISUEL — AJOUTÉ LE 2026-09-13, ET IL N AVAIT AUCUN
       BROUILLON, seul des dix-neuf. C est la fenêtre où l on DESSINE : on
       place, on redimensionne, on choisit des polices pendant de longues
       minutes — et tout partait à la fermeture. C est ce qui rendait la tâche
       #84 intestable : on n investit pas une heure de mise en page dans une
       fenêtre qui peut la jeter.
       ⚠ SON BROUILLON N EST PAS UN RELEVÉ DE CHAMPS : l état de cette fenêtre
       est le MODÈLE lui-même. Le brouillon est donc l objet, pas une liste de
       `f-…`. C est le premier de cette table dans ce cas, et c est pour ça que
       le contenu ci-dessous ressemble à une fiche plutôt qu à un formulaire. */
    fichier: 'promo-editeur.js', depuis: 'modèle garni, aperçu peint',
    quoi: 'Une mise en page',
    brouillon: {
      id: 'pp1', name: 'Étiquette prix — collection été', type: 'label',
      w: 2, h: 1, shape: 'rect', corner: 0.08, safe: 0.06,
      elements: [
        { id: 'e1', kind: 'text', name: 'Titre', text: 'SANDRIZA',
          xPct: 12, yPct: 14, wPct: 76, hPct: 28 },
      ],
    },
  },
  {
    /* Le PROJET du Studio (2026-09-25) : comme l editeur promotionnel, son etat
       vit dans des variables, pas dans des champs. Le brouillon est donc l objet
       que valeurs() rend — ici une photo de la photothèque (par son identifiant),
       un fantome sur << Studio epure >>. */
    fichier: 'studio.js', depuis: 'ecran de depart', quoi: 'Un projet du Studio',
    brouillon: {
      v: 1, VOIE: 'fantome', VOIE_CHOISIE: true, PRESET: 'studio-epure',
      FIL: { logoId: '', position: 'bd', taille: 20, opacite: 0.8, marge: 3 },
      MODELE_SEL: 'sophia', POSE_SEL: '34turn', AV: {},
      PHOTO_ID: 'ph1', PHOTO_NOM: 'Robe cintrée — face', PHOTO: '',
    },
  },
  {
    fichier: 'retour.js', depuis: 'photo manquante', quoi: 'Une modification de cette demande',
    /* BR_CHAMPS de retour.js, plus `r-generer` déclaré à part. */
    brouillon: {
      'r-statut': 'approuve', 'r-refus': '', 'r-transp': 'postes-canada',
      'r-service': 'expedited', 'r-poids': '0.8',
      /* ⚠ « Client », au masculin, et l'accord suit — sa consigne permanente.
         Le premier jet écrivait « Cliente jointe » : refusé par
         `banc-francais.js`, jusque dans un jeu d'épreuve. */
      'r-notes': 'Client joint par téléphone, étiquette à émettre.',
      'r-generer': false,
    },
  },
];

(function(){
  /* (2026-11-22) Recommandations : les fenêtres détachées de création (règle neuve, règle à modifier, liaison). */
  (function(){
    var L = JEU['recommandations.js']; if (!Array.isArray(L)) return;
    var base = L.filter(function(c){ return c.nom === 'regles garnies'; })[0]; if (!base) return;
    L.push({ nom: 'fenêtre détachée — nouvelle règle', id: 'regle:new', reponses: base.reponses, exige: ['id="reg-ok"', 'id="reg-type"'] });
    L.push({ nom: 'fenêtre détachée — modifier une règle', id: 'regle:r1', reponses: base.reponses, exige: ['id="reg-ok"'] });
    L.push({ nom: 'fenêtre détachée — liaison', id: 'liaison:p1', reponses: base.reponses, exige: ['id="rc-enr"'] });
  })();
})();

for (const c of CAS_REPRISE) {
  const liste = JEU[c.fichier];
  /* ⚠ ON LÈVE PLUTÔT QUE DE PERDRE LE CAS. Un `find` qui rend `undefined`
     donnerait un cas de reprise sans réponses : la fenêtre partirait par son
     chemin « indisponible », le contrôle resterait vert, et l'on aurait de
     nouveau un jeu d'épreuve qui ne mesure que son propre passage. */
  if (!Array.isArray(liste))
    throw new Error('CAS_REPRISE : ' + c.fichier + ' n’a pas de liste de cas dans ce fichier.');
  const base = liste.find((x) => x.nom === c.depuis);
  if (!base)
    throw new Error('CAS_REPRISE : le cas « ' + c.depuis + ' » de ' + c.fichier
      + ' n’existe plus — le cas de reprise en dérive et ne peut pas être bâti.');
  liste.push({
    nom: 'reprise d’une saisie en cours',
    id: base.id,
    exige: ['Une saisie non terminée', c.quoi, 'il y a 47 minutes', 'Repartir à neuf'],
    reponses: Object.assign({}, base.reponses, {
      'brouillon:lire': Object.assign({}, REPRISE, { brouillon: c.brouillon }),
    }),
  });
}

/* (2026-11-22) LES RÉGLAGES DÉPLACÉS DANS CONFIGURATION › MODULES : chaque module se dessine aussi en mode « config-seul ».
   Le cas réutilise les réponses du module (même pont, même données) : seul l'état d'ouverture change. */
(function(){
  var cloner = function(fichier, nom, trouver){
    var L = JEU[fichier]; if (!Array.isArray(L)) return;
    var base = L.filter(trouver)[0] || L[0]; if (!base) return;
    L.push({ nom: nom, id: 'config-seul', reponses: base.reponses });
  };
  // Fidélité : les réponses des onglets Ambassadrices, Parrainage et Paliers réunies (les quatre onglets du mode réglages).
  (function(){
    var L = JEU['fidelisation.js']; if (!Array.isArray(L)) return;
    var rep = {};
    L.forEach(function(c){ Object.keys(c.reponses || {}).forEach(function(k){ if (/^(identite|fidelisation:(liste|amb:donnees|par:donnees|pal:donnees))$/.test(k) && !rep[k]) rep[k] = c.reponses[k]; }); });
    L.push({ nom: 'réglages seuls (Configuration › Modules › Fidélité)', id: 'config-seul', reponses: rep });
  })();
  /* (2026-11-22, sa capture « maximum 2 lignes ») La sauvegarde la plus chargée : installateurs conservés, code de déploiement long. */
  (function(){
    var s = JEU['sauvegarde.js']; var c = Array.isArray(s) ? s[0] : null; var d = c ? c.reponses['sauvegarde:donnees'] : (s && s['sauvegarde:donnees']);
    if (d && Array.isArray(d.sauvegardes)) d.sauvegardes.unshift({ id: 'bk_2026-10-28T17-16-00', encKey: 'backups/2026-10/bk_2026-10-28T17-16-00.enc', createdAt: '2026-10-28T17:16:00Z',
      commit: 'deploy-2026-10-28-a1b2c3', note: '8.12.0', r2Objects: 271, blobBytes: 288768, totalBytes: 248512000, tailleBase: '282 Ko', tailleApp: '236 Mo', taille: '237 Mo',
      appVersion: '8.12.0', appFichiers: 3, total: 200, produits: 3, commandes: 0, factures: 0 });
  })();
  /* (2026-11-22) Clientèle 360 : la vue réelle du moteur (assets/js/clientele.js, client fictif complet), un cas par onglet. */
  (function(){
    var L = JEU['client.js']; if (!Array.isArray(L) || !L[0]) return;
    var V = {"ok":true,"id":"u1","segment":"fidele","valeur":{"total":960,"total12":880,"commandes":6,"annulees":1,"panierMoyen":160,"premiere":"2025-10-17T15:49:28.386Z","derniere":"2026-10-22T15:49:28.386Z","joursDepuis":30,"intervalle":74,"rembourse":89,"net":871},"commandes":[{"id":"o0","numero":"C-0002-22400","date":"2026-10-22T15:49:28.386Z","total":150,"statut":"delivered","articles":2,"comptoir":false,"coupon":""},{"id":"o1","numero":"C-0002-22401","date":"2026-09-07T15:49:28.386Z","total":160,"statut":"delivered","articles":2,"comptoir":false,"coupon":"BIENVENUE"},{"id":"o2","numero":"C-0002-22402","date":"2026-07-24T15:49:28.386Z","total":170,"statut":"cancelled","articles":2,"comptoir":false,"coupon":""},{"id":"o3","numero":"C-0002-22403","date":"2026-06-09T15:49:28.386Z","total":180,"statut":"delivered","articles":2,"comptoir":false,"coupon":""},{"id":"o4","numero":"C-0002-22404","date":"2026-04-25T15:49:28.386Z","total":190,"statut":"delivered","articles":2,"comptoir":false,"coupon":""},{"id":"o5","numero":"C-0002-22405","date":"2026-03-11T15:49:28.386Z","total":200,"statut":"delivered","articles":2,"comptoir":false,"coupon":""},{"id":"g1","numero":"C-0002-22300","date":"2025-10-17T15:49:28.386Z","total":80,"statut":"delivered","articles":1,"comptoir":false,"coupon":""}],"retours":[{"id":"ret_1","date":"2026-11-01T15:49:28.386Z","commande":"C-0002-22412","statut":"refunded","articles":1,"motif":"Taille"}],"remboursements":[{"id":"rf1","date":"2026-10-16","montant":89,"commande":"C-0002-22412","moyen":""}],"credits":[],"fidelite":{"points":420,"pointsGeles":0,"palier":"","journal":[{"date":"2026-10-01","points":150,"motif":"commande livrée"}],"parrainCode":"SZ-7K3P9Q","parrainees":1,"ambassadrice":false},"echanges":{"support":[{"id":"sup_1","date":"2026-11-16T15:49:28.386Z","sujet":"Livraison","commande":"","statut":"answered","repondu":true}],"avis":[{"id":"rv1","date":"2026-11-12T15:49:28.386Z","produit":"Robe Mila","note":5,"statut":"approved"}],"questions":[]},"marketing":{"infolettre":"abonne","abonneLe":"2025-01-01","desabonneLe":"","sms":false,"relances":[],"coupons":[{"code":"BIENVENUE","fois":1}]},"comptes":{"commandes":7,"retours":2,"echanges":2,"relances":0}};
    L.forEach(function(c){ c.reponses['client:vue360'] = V; });
    var base = L[0];
    ['commandes', 'retours', 'fidelite', 'echanges', 'marketing'].forEach(function(o){
      L.push({ nom: 'Clientèle 360 — onglet ' + o, id: base.id + '#' + o, reponses: base.reponses, exige: ['class="c3-ong"'] });
    });
  })();
  cloner('newsletter.js', 'réglages seuls (Configuration › Modules › Infolettre)', function(c){ return c.reponses && c.reponses['newsletter:cfgDonnees']; });
})();

/* (2026-11-26, 9.2.44) LES DEUX FENÊTRES QUI N'ÉTAIENT PAS ÉPROUVÉES : Publier (synchro) et les NIP. La fenêtre Publier
   pose UNE opération (config:bt:sync) avec une sous-action en argument ; le faux pont du navigateur rend la MÊME réponse
   à toutes : elle porte donc à la fois l'analyse (elements), l'historique (envois, noms) et les planifiées (planifs).
   Les heures sont relatives à maintenant : la planifiée est toujours « à venir ». */
(function(){
  const maintenant = Math.floor(Date.now() / 1000);
  const SYNC = (planifs) => ({ ok: true,
    elements: [
      { tbl: 'products', cle: 'v5bvahbb2nx3', titre: 'Chemise Walla', sens: 'test', jeton: 'j1', controles: [],
        champs: [{ champ: 'price', prod: 135, test: 150 }, { champ: 'salePrice', prod: 67.5, test: 75 }] },
      { tbl: 'products', cle: 'p-franklin', titre: 'T-shirt Franklin', sens: 'conflit', jeton: 'j2', controles: [],
        champs: [{ champ: 'description', prod: 'Coton bio, coupe droite.', test: 'Coton biologique, coupe droite et col rond.' }] },
      { tbl: 'config', cle: 'shop_maint', sens: 'prod', jeton: 'j3', controles: [],
        champs: [{ champ: 'message', prod: 'Retour lundi', test: '' }] },
    ],
    envois: [
      { id: 'e1', lot: 'L1', le: maintenant - 3600, par: 'Administrateur Principal', tbl: 'products', cle: 'v5bvahbb2nx3', titre: 'Chemise Walla' },
      { id: 'e2', lot: 'L1', le: maintenant - 3600, par: 'Administrateur Principal', tbl: 'config', cle: 'livraison' },
    ],
    noms: { L1: 'Essai planifié' },
    planifs,
  });
  JEU['synchro.js'] = [
    { nom: 'à publier, un conflit, une planifiée en attente', id: '', reponses: { 'config:bt:sync': SYNC([
      { id: 'p1', nom: 'Collection hiver', quand: maintenant + 7200, etat: 'attente', par: 'Administrateur Principal',
        elements: [{ tbl: 'products', cle: 'v5bvahbb2nx3', titre: 'Chemise Walla' }] }]) } },
    { nom: 'rien de planifié', id: '', reponses: { 'config:bt:sync': SYNC([]) } },
    // (2026-12-28, sa capture : une seule carte par page, 29 pages) vingt-sept fiches neuves et deux réglages
    { nom: 'vingt-sept fiches neuves', id: '', reponses: { 'config:bt:sync': { ok: true, ms: 5000, envois: [], noms: {}, planifs: [],
      elements: Array.from({ length: 27 }, (_, i) => ({ tbl: 'products', cle: 'n' + i, titre: ['Cape Balmoral', 'Écharpe Bordeaux à motifs cachemire', 'Foulard Marrakech'][i % 3] + ' ' + (i + 1), sens: 'test', type: 'ajout', jeton: 'n' + i,
        controles: i % 5 ? [] : ['stock_vide'], vignette: IMAGE, photos: { test: [IMAGE, IMAGE, IMAGE], prod: [] }, ctx: { test: { prix: 119.99, solde: i % 4 ? 0 : 89.99, cout: 40 }, prod: null }, champs: [{ champ: '(fiche)', prod: null, test: '…' }] }))
        .concat([{ tbl: 'config', cle: 'brand_name', titre: 'Nom de la marque', sens: 'test', type: 'modif', jeton: 'c1', controles: [], champs: [{ champ: '(valeur)', sens: 'test', prod: 'SANDRIZA', test: 'Sandriza' }] },
          { tbl: 'config', cle: 'ship_cfg', titre: 'Livraison', sens: 'test', type: 'modif', jeton: 'c2', controles: [], champs: [{ champ: 'freeThreshold', sens: 'test', prod: '100', test: '89' }] }]) } } },
    { nom: 'analyse refusée', id: '', reponses: { 'config:bt:sync': { ok: false, motif: 'refus' } } },
    /* (2026-11-28, sa capture : « Photothèque — 1 champ modifié » et un bloc VALEUR en JSON) LES RÉGLAGES SE LISENT : une
       liste arrive avec son DELTA (éléments nommés), un champ technique est marqué tech, une valeur simple suit son champ.
       tools/banc-publication-lisible.js relit ce cas et refuse tout JSON, toute empreinte, tout identifiant interne. */
    { nom: 'réglages lisibles (listes, technique, valeurs simples)', id: '', reponses: { 'config:bt:sync': { ok: true, envois: [], noms: {}, planifs: [],
      elements: [
        { tbl: 'config', cle: 'promos', titre: 'Promotions', sens: 'test', type: 'modif', jeton: 'r1', champs: [{ champ: '(valeur)', sens: 'test',
          prod: '[{"id":"p1","name":"Hiver 20 %","discountValue":20}]', test: '[{"id":"p1","name":"Hiver 30 %","discountValue":30}]',
          delta: { n: { ajoutes: 1, retires: 1, modifies: 1 }, tech: 0, ordre: false,
            ajoutes: [{ lib: 'Noël en rouge' }], retires: [{ lib: 'Vieille vente' }],
            modifies: [{ it: { lib: 'Hiver 30 %' }, champs: [{ champ: 'active', avant: true, apres: false }, { champ: 'endDate', avant: '2026-12-24', apres: '2027-01-05' }, { champ: 'discountType', avant: 'percent', apres: 'fixed' }] }] } }] },
        { tbl: 'config', cle: 'photo_lib', titre: 'Photothèque', sens: 'test', type: 'modif', jeton: 'r2', champs: [{ champ: '(valeur)', sens: 'test', tech: true,
          prod: '[{"bgKey":"","code":"PH-000001","empreinte":"54c3aa","id":"ph1"}]', test: '[{"bgKey":"k","code":"PH-000001","empreinte":"99ff00","id":"ph1"}]',
          delta: { n: { ajoutes: 0, retires: 0, modifies: 0 }, ajoutes: [], retires: [], modifies: [], tech: 1, ordre: false } }] },
        { tbl: 'config', cle: 'ship_cfg', titre: 'Livraison', sens: 'test', type: 'modif', jeton: 'r3', champs: [
          { champ: 'freeThreshold', sens: 'test', prod: '100', test: '89' }, { champ: 'international', sens: 'test', prod: 'false', test: 'true' },
          { champ: 'maj', sens: 'test', tech: true, prod: '2026-11-01T10:00:00Z', test: '2026-11-28T10:00:00Z' }] },
        { tbl: 'config', cle: 'brand_name', titre: 'Nom de la marque', sens: 'test', type: 'modif', jeton: 'r4', champs: [{ champ: '(valeur)', sens: 'test', prod: 'SANDRIZA', test: 'Sandriza' }] },
        { tbl: 'config', cle: 'cabine_mannequin', titre: 'Mannequin de la cabine', sens: 'test', type: 'modif', jeton: 'r5', champs: [{ champ: '(valeur)', sens: 'test', prod: '', test: 'ferme' }] },
        { tbl: 'config', cle: 'rec_manual', titre: 'Recommandations choisies', sens: 'test', type: 'modif', jeton: 'r6', champs: [
          { champ: 'p_walla', sens: 'test', prod: '["p_a"]', test: '["p_a","p_b"]' }, { champ: 'p_franklin', sens: 'test', prod: '["p_c"]', test: '[]' }] },
        { tbl: 'config', cle: 'nav_cfg', titre: 'Navigation', sens: 'prod', type: 'modif', jeton: 'r7', champs: [{ champ: '(valeur)', sens: 'prod',
          prod: '[]', test: '[]', delta: { n: { ajoutes: 0, retires: 1, modifies: 0 }, ajoutes: [], retires: [{ lib: 'Cabine d’essayage' }], modifies: [], tech: 0, ordre: false } }] },
        { tbl: 'config', cle: 'tax_rules', titre: 'Taxes', sens: 'test', type: 'modif', jeton: 'r8', champs: [{ champ: 'lastReviewed', sens: 'test', prod: '2026-01-15', test: '2026-11-28' }] },
        { tbl: 'products', cle: 'p-robe', titre: 'Robe Mila', sens: 'test', type: 'modif', jeton: 'r9', controles: ['sous_cout'], champs: [
          { champ: 'price', sens: 'test', prod: '89', test: '69' }, { champ: 'active', sens: 'test', prod: 'false', test: 'true' },
          { champ: 'publieLe', sens: 'test', prod: null, test: '2026-12-01' }, { champ: 'colorVariants', sens: 'test', prod: '[]', test: '[]',
            delta: { n: { ajoutes: 2, retires: 0, modifies: 0 }, ajoutes: [{ lib: 'Rouge' }, { lib: 'Noir' }], retires: [], modifies: [], tech: 0, ordre: false } }] },
      ] } },
      exige: ['Promotions', 'Noël en rouge', 'Vieille vente', 'Changement technique sans effet visible', 'Livraison', 'Nom de la marque'] },
  ];
  JEU['nips.js'] = [
    { nom: 'deux NIP posés, un non', id: '', reponses: { 'nip:etat': { ok: true,
      caisse: { defini: true, pose: new Date((maintenant - 86400 * 12) * 1000).toISOString(), par: 'Administrateur Principal', bloqueMinutes: 0 },
      photos: { defini: true, pose: new Date((maintenant - 86400 * 3) * 1000).toISOString(), par: 'Brigitte Brousseau', bloqueMinutes: 4 },
      frais: { defini: false },
      atelier: { proteges: 2, modeles: 5 }, urgence: { actif: false } } } },
    { nom: 'aucun NIP', id: '', reponses: { 'nip:etat': { ok: true, caisse: { defini: false }, photos: { defini: false }, frais: { defini: false } } } },
    { nom: 'refus (droits)', id: '', reponses: { 'nip:etat': { ok: false, motif: 'forbidden' } } },
  ];
  /* (2026-11-29, sa capture : la carte « Cabine d'essayage » DÉBORDAIT au bas de la fiche, vignettes coupées) Aucun jeu ne
     montrait la cabine PRÊTE avec ses vignettes : aucun banc de rendu ne l'avait donc jamais dessinée. Ce cas la pose. */
  (function () {
    const m = (JEU['produit.js'] || []).find((c) => c.nom === 'modification, avec journal');
    if (!m) return;
    const fiche = Object.assign({}, m.reponses['produit:lire'].fiche, { photoDos: IMAGE });
    JEU['produit.js'].push({ nom: 'cabine prête (face + dos, vignettes)', id: 'p_0001', reponses: Object.assign({}, m.reponses, {
      'produit:lire': Object.assign({}, m.reponses['produit:lire'], { fiche }),
      'cabine:etat': { ok: true, requise: true, ouverte: true, pret: true, mannequin: 'm1', dejaPaye: 0.13, vues: '2', aFaire: 0,
        face: { reconnue: true }, dos: { reconnue: true }, calques: {},
        angles: [{ angle: 'a000', etat: 'reussi', exige: true, image: IMAGE }, { angle: 'a180', etat: 'reussi', exige: true, image: IMAGE }] },
    }) });
    /* (2026-12-29) « Corriger les photos » : six photos différentes (deux pages), une correction gratuite prête, une photo de travers. */
    const im = (c) => 'data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 30 40%22><rect width=%2230%22 height=%2240%22 fill=%22%23' + c + '%22/></svg>';
    JEU['produit.js'].push({ nom: 'photos à corriger', id: 'p_0001', reponses: Object.assign({}, m.reponses, {
      'produit:lire': Object.assign({}, m.reponses['produit:lire'], { fiche: Object.assign({}, fiche, { image: im('8a6f5a'), images: [im('8a6f5a')], photoDos: im('6f5a8a'),
        additionalImages: { derriere: im('6f5a8a'), devant: im('5a8a6f'), coteG: im('8a5a6f'), coteD: im('5a6f8a'), autres: im('6f8a5a') } }) }),
      'studio:estimer': { ok: true, coutMax: 0.069, credits: 1 }, 'produit:photoVerifier': { ok: true, genre: 'isolee', image: im('445566'), aRedresser: true },
    }) });
  })();
})();

/* (2026-12-29, sa capture : le pied du Studio écrasé) L'IMPORTATION DE PHOTOS n'avait AUCUN jeu : les bancs de rendu la mesuraient
   VIDE. Un lot au Studio comme le sien : 13 pièces, 25 photos, deux ensembles, et TOUS les boutons à la fois. */
(function () {
  const im = 'data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 30 40%22><rect width=%2230%22 height=%2240%22 fill=%22%238a6f5a%22/></svg>';
  const noms = ['Ensemble jogging effet daim', 'Ensemble jogging gris chiné', 'Veste capuche mix denim tricot', 'Veste zippée denim tricot noir', 'Veste zippée denim tricot gris',
    'Cardigan marine à poches de denim', 'Poncho frangé', 'Robe longue plissée', 'Manteau long à ceinture', 'Pantalon large', 'Chemisier satiné', 'Jupe portefeuille', 'Pull col montant'];
  const combien = [3, 3, 3, 1, 1, 2, 2, 2, 2, 2, 1, 1, 2], groupes = [], photos = [];
  noms.forEach((nom, i) => {
    const id = 'g' + (i + 1), ens = i < 2;
    groupes.push(Object.assign({ id, nom, categorie: '' }, ens ? { ensemble: { pieces: [{ n: 1, nom: 'veste zippée capuche' }, { n: 2, nom: 'pantalon large' }] },
      decompo: { montage: { id: 'm' + i, url: im }, pieces: [] } } : {}));
    for (let k = 0; k < combien[i]; k++) photos.push({ id: 'p' + (photos.length + 1), ordre: photos.length + 1, groupe: id, piece: 0, role: ['face', 'cote', 'dos'][k], nom: 'IMG_' + (photos.length + 1) + '.jpg', url: im, apercu: im,
      studio: { etat: 'fait', geste: ens ? 'humain' : 'fantome', vue: 'face', palier: 'standard', choix: 'resultat', finition: 5, consigne: 1, resultat: { id: 'r' + photos.length, url: im, apercu: im }, qc: { verdict: 'ok', controles: [] } } });
  });
  const lot = { id: 'lot1', nom: 'Import photos — 2026-12-28', etape: 'studio', creeLe: '2026-12-28T15:00:00Z', groupes, photos, studio: { fond: 'blanc' }, coutStudio: 2.61 };
  const g = (id, teinte) => ({ id, prete: true, aIsoler: [], teinte });
  JEU['import-photos.js'] = [{ nom: 'lot au Studio, toutes les corrections offertes', id: '', reponses: {
    'importphotos:etat': { ok: true, lots: [lot], lot, categories: [] },
    'importphotos:decompoPlan': { ok: true, decompo: { groupes: [g('g1', 0.045), g('g2', 0.045)], unite: 0.13, total: 0, credits: 0, teinte: 0.09 } },
    'importphotos:vignettes': { ok: true, vignettes: {} },
  } }];
})();

module.exports = JEU;
