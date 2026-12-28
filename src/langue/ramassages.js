'use strict';

/*
 * RAMASSAGES ET RAPPORT TRANSPORTEURS — les deux langues
 * =============================================================================
 * ⚠⚠ ON NE TRADUIT QUE CE QUI SE LIT. Les NOMS de transporteurs (Postes Canada,
 * FedEx, Purolator), les numeros de suivi, les adresses et les montants viennent
 * de la base ou du transporteur : rien de tout cela n est ici.
 *
 * ⚠ « Expediee » avec une majuscule, dans « une commande doit etre marquee
 * Expediee », designe un STATUT de commande tel qu il s affiche. On traduit la
 * phrase ; la VALEUR du statut, elle, ne bouge pas — c est elle qui vit dans la
 * base, et `banc-langue-donnees` refuserait qu on y touche.
 *
 * ⚠ LES HEURES restent au format d ici (09 h / 17 h) : c est une fenetre de
 * ramassage reelle, pas une convention d ecriture.
 */

module.exports = {
  /* ── LE PIED DE LISTE ET L EXPORT (2026-09-19) ─────────────────────────
     ⚠ LES NUMEROS DE COMMANDE tiennent dans UNE cellule, separes par un
     point-virgule. A l ecran ce sont des pastilles cote a cote ; dans un
     fichier il faut qu ils ne cassent pas le CSV — d ou le point-virgule et
     non la virgule, qui est notre separateur de colonnes.
     ⚠ << Planifie par >> et << Annule par >> deviennent DEUX colonnes : a
     l ecran ils se suivent dans la meme phrase, mais on trie par l un OU
     l autre, jamais par les deux ensemble. */
  'ramassage': 'pickup',
  'ramassages': 'pickups',
  'Confirmation': 'Confirmation',
  'Planifié par': 'Scheduled by',
  'Annulé par': 'Cancelled by',
  'Commandes': 'Orders',
  'La liste des ramassages': 'The pickup list',
  'Ramassage': 'Pickup',
  'colis': 'parcels',
  /* Les DEUX alternatives en entier — voir tools/banc-pluriel-colle.js. */
  'expéditions': 'shipments',
  'Ramassages et rapport — Administration Sandriza': 'Pickups and report — Sandriza Administration',
  'Ramassages et rapport': 'Pickups and report',
  'Expéditions indisponibles': 'Shipments unavailable',
  'Votre rôle ne donne pas accès aux expéditions.': 'Your role does not give access to shipments.',

  /* ── LES DEUX ONGLETS ───────────────────────────────────────────────────── */
  '📅 Ramassages': '📅 Pickups',
  '📊 Rapport transporteurs': '📊 Carrier report',

  /* ── PLANIFIER ──────────────────────────────────────────────────────────── */
  '📦 Planifier un ramassage': '📦 Schedule a pickup',
  '📦 Planifier les ramassages —': '📦 Schedule pickups —',
  'Aucun ramassage planifié.': 'No pickup scheduled.',
  'Aucun colis à ramasser pour l’instant.': 'No parcel to pick up right now.',
  'Aucun colis à ramasser.': 'No parcel to pick up.',
  'Une commande doit être marquée Expédiée et avoir un numéro de suivi.':
    'An order must be marked Shipped and have a tracking number.',
  '📅 Prévu le': '📅 Scheduled for',
  ', entre 09 h et 17 h': ', between 09:00 and 17:00',
  /* ⚠ Deux facons dont un transporteur recoit la demande : par son API, ou par
     un appel de quelqu un. La seconde est une CONSIGNE, pas un etat. */
  'API — demande automatique': 'API — automatic request',
  'à contacter manuellement': 'to be contacted manually',
  'Poids estimé par colis (kg)': 'Estimated weight per parcel (kg)',
  'Endroit du ramassage': 'Pickup location',
  '📨 Envoyer les demandes': '📨 Send the requests',

  /* ── ANNULER ────────────────────────────────────────────────────────────── */
  'Confirmer l’annulation ?': 'Confirm cancellation?',
  'Confirmation :': 'Confirmation:',
  '· planifié par': '· scheduled by',
  '· annulé par': '· cancelled by',
  'L’annulation a échoué auprès du transporteur.': 'The carrier refused the cancellation.',
  'Annulation auprès du transporteur…': 'Cancelling with the carrier…',
  'Ramassage annulé.': 'Pickup cancelled.',

  /* ── LE RAPPORT ─────────────────────────────────────────────────────────── */
  'Aucune expédition enregistrée.': 'No shipment recorded.',
  'Par transporteur —': 'By carrier —',
  'Les 60 dernières expéditions': 'The last 60 shipments',
  /* ⚠ En-tetes groupes, ecrits d un bloc dans le gabarit. */
  'Transporteur Colis': 'Carrier Parcels',
  'Total frais Moy. par colis': 'Total cost Avg. per parcel',
  'Commande Date Transporteur': 'Order Date Carrier',
  'Suivi Frais Statut': 'Tracking Cost Status',

  /* ── CE QUI SE DIT PENDANT L ATTENTE ────────────────────────────────────── */
  'Lecture des colis prêts…': 'Reading parcels ready to ship…',
  'Demandes envoyées aux transporteurs…': 'Requests sent to the carriers…',

  /* ⚠ L émoji vit dans son propre <span> : la chaîne du gabarit est le texte
     SEUL, avec ses espaces. */
  ' Prévu le ': ' Scheduled for ',
  'Transporteur': 'Carrier',
  'Colis': 'Parcels',
  'Total frais': 'Total cost',
  'Moy. par colis': 'Avg. per parcel',
  'Commande': 'Order',
  'Date': 'Date',
  'Suivi': 'Tracking',
  'Frais': 'Cost',
  'Statut': 'Status',

  /* ── LA LONGUE TRAINE (voir banc-langue-residuel) ───────────────────────── */
  /* ⚠ CE SONT DES PASTILLES, PAS DES ETATS : ce qui decide est `r.annule`,
     `o.livree`, `o.ramasse` — des booleens qui ne passent pas par ces mots. */
  'Planifier les ramassages —': 'Schedule pickups —',
  'Envoyer les demandes': 'Send the requests',
  'Annulé': 'Cancelled',
  'Planifié': 'Scheduled',
  'Livrée': 'Delivered',
  'Expédiée': 'Shipped',
  'expédition': 'shipment',
  'ramassé': 'picked up',

  /* ── CE QUE LE BANC RESIDUEL A TROUVE ──────────────────────────────────── */
  'Poids estimé par colis en kilogrammes': 'Estimated weight per parcel in kilograms',
  'Ramassages': 'Pickups',
  'Rapport transporteurs': 'Carrier report',
  'Planifier un ramassage': 'Schedule a pickup',

  /* ── LES MOTS SEULS (2026-09-13) ─────────────────────────────────────────── */
  'Fermer': 'Close',
  'TOTAL': 'TOTAL',
  // La refonte, comme l'Inventaire (2026-09-25).
  'Planifiés': 'Scheduled',
  'ramassages à venir ou faits': 'pickups upcoming or done',
  'dans les ramassages planifiés': 'in scheduled pickups',
  'Annulés': 'Cancelled',
  'gardés au registre': 'kept on record',
  ' colis': ' parcels',
  // 2026-10-15 : confirmations en boîte à part.
  'Annuler le ramassage': 'Cancel the pickup',
  'Le ramassage': 'The pickup',
  'du': 'on',
  'sera annulé auprès du transporteur. Pour le rétablir, il faudra en planifier un nouveau.': 'will be cancelled with the carrier. To restore it, a new pickup will have to be scheduled.',
  'Conserver': 'Keep',
  /* (2026-10-25, audit) Textes visibles qui restaient hors T(). */
  'Choisir les colis, la date et le poids du ramassage': 'Choose the parcels, date and weight of the pickup',
  'janvier': 'January',
  'février': 'February',
  'mars': 'March',
  'avril': 'April',
  'mai': 'May',
  'juin': 'June',
  'juillet': 'July',
  'août': 'August',
  'septembre': 'September',
  'octobre': 'October',
  'novembre': 'November',
  'décembre': 'December',
  'dim.': 'Sun',
  'lun.': 'Mon',
  'mar.': 'Tue',
  'mer.': 'Wed',
  'jeu.': 'Thu',
  'ven.': 'Fri',
  'sam.': 'Sat',
  'Quand': 'When',
  'Jours ouvrables': 'Business days',
  'Date du ramassage': 'Pickup date',
  'À partir de': 'From',
  'Jusqu’à': 'Until',
  'Où': 'Where',
  'Adresse de la boutique :': 'Shop address:',
  'Colis à faire ramasser': 'Parcels to be picked up',
  'demande automatique': 'automatic request',
  'transporteurs': 'carriers',
  'transporteur': 'carrier',
  'Aucun colis choisi.': 'No parcel selected.',
  'L’heure de fin doit suivre l’heure de début (au moins 2 h d’écart).': 'The end time must come after the start time (at least 2 h apart).',
  'Ces colis sont déjà en cours de planification sur un autre poste.': 'These parcels are already being scheduled on another computer.',
  'Les colis prêts n’ont pas pu être lus.': 'The ready parcels could not be read.',
  "Planification déjà lancée par un autre utilisateur.": "Scheduling already started by another user.",
};
