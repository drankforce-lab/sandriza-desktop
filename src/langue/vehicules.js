'use strict';

/*
 * VÉHICULES ET DÉPLACEMENTS — les deux langues (2026-10-02)
 * =============================================================================
 * ⚠ LE VOCABULAIRE FISCAL EST CELUI DE L'ARC ET DE REVENU QUÉBEC, pas une
 * traduction libre — cet écran sera relu par un comptable :
 *
 *   frais de véhicule à moteur   = motor vehicle expenses   (T2125, ligne 9281)
 *   registre des déplacements    = logbook / trip log        (guide T4002)
 *   km d'affaires                = business kilometres
 *   part d'affaires              = business-use percentage
 *   odomètre                     = odometer
 *   CTI (crédit de taxe sur les intrants)          = ITC (input tax credit)
 *   RTI (remboursement de la taxe sur les intrants) = ITR (input tax refund)
 *
 * ⚠ « kilometres » à la canadienne (et non « kilometers ») : l'application parle
 * l'anglais du Canada, comme ses montants (en-CA).
 *
 * ⚠ LES NOMS DES TYPES DE FRAIS ET DES RAISONS NE SONT PAS ICI : ils arrivent du
 * site avec les données ({ cle, nom }) et se traduisent à l'affichage par
 * `szTd` (src/vocabulaire-site.js). Ce qui repart au site est TOUJOURS la clé.
 *
 * ⚠ AUCUNE APOSTROPHE DROITE dans une valeur : chaque phrase est posée dans une
 * chaîne entre apostrophes du script de la page. L'apostrophe typographique (’)
 * ne referme rien.
 */

module.exports = {
  /* ── Titre et cadre ─────────────────────────────────────────────────────── */
  'Véhicules et déplacements — Administration Sandriza': 'Vehicles and mileage — Sandriza Administration',
  'Véhicules et déplacements': 'Vehicles and mileage',
  'Registre indisponible': 'Logbook unavailable',
  'Registre des déplacements': 'Trip log',
  'Véhicules': 'Vehicles',
  'Changements de véhicule': 'Vehicle changes',
  'Dépenses du véhicule': 'Vehicle expenses',
  'Bilan fiscal': 'Tax summary',
  'Des renseignements manquent': 'Information is missing',
  'Année': 'Year',
  '+ Inscrire un véhicule': '+ Add a vehicle',
  'Ouvrir les Dépenses': 'Open Expenses',
  "Inscrivez d’abord les deux véhicules.": "Register both vehicles first.",
  'La saisie en cours est gardée : elle reste dans le formulaire.': 'Your entry in progress is kept: it stays in the form.',
  'Lecture seule.': 'Read-only.',
  'Votre rôle permet de consulter le registre et le bilan, pas de les modifier.':
    'Your role lets you view the logbook and the summary, not change them.',
  'Page': 'Page',

  /* ── Les refus du site ──────────────────────────────────────────────────── */
  'Votre rôle ne permet pas cette opération sur le registre des véhicules.':
    'Your role does not allow this operation on the vehicle logbook.',
  "Module indisponible. Actualisez la fenêtre principale (Ctrl+R).": "Module unavailable. Refresh the main window (Ctrl+R).",
  'Donnez un nom au véhicule (par exemple « Civic 2021 »).': 'Give the vehicle a name (for example “Civic 2021”).',
  'La date de retrait précède la date d’acquisition.': 'The retirement date is before the acquisition date.',
  'L’odomètre de fin doit dépasser celui du début : un compteur ne recule pas.':
    'The ending odometer must be higher than the starting one: an odometer does not run backwards.',
  'Cette fiche n’existe plus — elle a peut-être été retirée depuis un autre poste. Le registre a été relu.':
    'This record no longer exists — it may have been removed from another workstation. The logbook was reloaded.',
  'Année invalide.': 'Invalid year.',
  'Date invalide.': 'Invalid date.',
  'Choisissez un véhicule.': 'Choose a vehicle.',
  'Ce véhicule n’était pas en service à cette date (avant son acquisition ou après son retrait).':
    'This vehicle was not in service on that date (before it was acquired or after it was retired).',
  'Indiquez la destination du déplacement.': 'Enter the trip destination.',
  'Choisissez la raison d’affaires du déplacement.': 'Choose the business purpose of the trip.',
  "Précision obligatoire pour « Autre raison d’affaires ».": "Details required for “Other business reason”.",
  'Indiquez les kilomètres parcourus, ou l’odomètre au départ et à l’arrivée.':
    'Enter the kilometres driven, or the odometer at departure and arrival.',
  "Distance supérieure à 2 000 km. Vérifiez la saisie.": "Distance over 2,000 km. Check the entry.",
  'Le véhicule sortant et le véhicule entrant sont le même.': 'The outgoing and incoming vehicles are the same.',
  'Indiquez l’odomètre du véhicule sortant au jour du changement.': 'Enter the outgoing vehicle’s odometer on the day of the change.',
  'Indiquez l’odomètre du véhicule entrant au jour du changement.': 'Enter the incoming vehicle’s odometer on the day of the change.',
  "Échec de l’enregistrement au serveur. Vérifiez la connexion et réessayez.": "Saving to the server failed. Check the connection and try again.",
  'Ce véhicule porte': 'This vehicle has',
  'déplacement': 'trip',
  'déplacements': 'trips',
  'et': 'and',
  'dépense': 'expense',
  'dépenses': 'expenses',
  ': ils justifient des déductions, on ne le supprime pas. Donnez-lui plutôt une date de retrait (bouton Modifier).':
    ': they support deductions, so it is not deleted. Give it a retirement date instead (Edit button).',
  'Choisissez au moins un véhicule : le sortant, l’entrant, ou les deux.':
    'Choose at least one vehicle: the outgoing one, the incoming one, or both.',
  'L’odomètre au retrait doit dépasser celui de l’acquisition.': 'The odometer at retirement must be higher than at acquisition.',
  'Véhicule retiré du registre': 'Vehicle removed from the logbook',

  /* ── D'où vient un odomètre ─────────────────────────────────────────────── */
  'saisi': 'entered',
  'repris de la fin': 'carried over from the end of',
  'relevé à l’acquisition': 'read at acquisition',
  'relevé au retrait': 'read at retirement',
  'repris du début': 'carried over from the start of',

  /* ── Registre ───────────────────────────────────────────────────────────── */
  'Odomètre illisible : des chiffres seulement.': 'Unreadable odometer: digits only.',
  'L’odomètre d’arrivée doit dépasser celui du départ.': 'The arrival odometer must be higher than the departure one.',
  'Kilomètres retenus :': 'Kilometres counted:',
  '(lus à l’odomètre, ils l’emportent)': '(read on the odometer, they take precedence)',
  'Kilomètres illisibles : un nombre plus grand que zéro.': 'Unreadable kilometres: a number greater than zero.',
  'aller-retour': 'round trip',
  'Kilomètres retenus : —': 'Kilometres counted: —',
  'Km d’affaires': 'Business km',
  'la somme du registre': 'the logbook total',
  'Km totaux': 'Total km',
  'lus à l’odomètre': 'read on the odometer',
  'odomètre à compléter': 'odometer to complete',
  'Part d’affaires': 'Business use',
  'À établir': 'To be established',
  'km d’affaires ÷ km totaux': 'business km ÷ total km',
  'Déplacements': 'Trips',
  'inscrits en': 'logged in',
  'Déductible': 'Deductible',
  'dépenses de véhicule, part appliquée': 'vehicle expenses, business share applied',
  'Aucun véhicule inscrit': 'No vehicle registered',
  "Inscrivez un véhicule et son odomètre de départ.": "Register a vehicle and its starting odometer reading.",
  "Droit requis pour inscrire un véhicule.": "Permission required to register a vehicle.",
  'Filtrer par véhicule': 'Filter by vehicle',
  'Tous les véhicules': 'All vehicles',
  'Aucun déplacement inscrit': 'No trip logged',
  'pour ce véhicule en': 'for this vehicle in',
  'en': 'in',
  "Aucun déplacement.": "No trips.",
  'Date': 'Date',
  'Véhicule': 'Vehicle',
  'Trajet et raison': 'Route and purpose',
  'Km': 'Km',
  'commande': 'order',
  'Double-cliquez pour modifier': 'Double-click to edit',
  'Lus à l’odomètre': 'Read on the odometer',
  'Supprimer ce déplacement': 'Delete this trip',
  'Total': 'Total',
  'Inscrire un déplacement': 'Log a trip',
  'Votre rôle permet de consulter le registre, pas d’y inscrire des déplacements.':
    'Your role lets you view the logbook, not log trips in it.',
  'Aucun véhicule n’est en service en': 'No vehicle is in service in',
  ' : inscrivez le véhicule utilisé, ou corrigez ses dates d’acquisition et de retrait (onglet Véhicules).':
    ': add the vehicle used, or correct its acquisition and retirement dates (Vehicles tab).',
  'Modifier le déplacement': 'Edit the trip',
  'Ajouter un déplacement': 'Add a trip',
  '— choisir —': '— choose —',
  'Départ': 'From',
  'La boutique, le bureau…': 'The store, the office…',
  'Destination': 'Destination',
  'Ville, adresse ou lieu': 'City, address or place',
  'Raison d’affaires': 'Business purpose',
  'Précision (obligatoire)': 'Details (required)',
  'Précision (facultative)': 'Details (optional)',
  'Fournisseur, client, objet…': 'Supplier visited, client, subject…',
  'Kilomètres parcourus': 'Kilometres driven',
  'Aller-retour (× 2)': 'Round trip (× 2)',
  'N° de commande (facultatif)': 'Order no. (optional)',
  'pour une livraison': 'for a delivery',
  'odomètre à l’arrivée': 'odometer at arrival',
  'Annuler la modification': 'Cancel the edit',
  'Vider': 'Clear',
  '+ Ajouter le déplacement': '+ Add the trip',
  "Déplacements d’affaires seulement, hors trajet domicile-travail.": "Business trips only, excluding commuting.",

  /* ── Véhicules ──────────────────────────────────────────────────────────── */
  'Retiré le': 'Retired on',
  'Pas en service en': 'Not in service in',
  'En service': 'In service',
  'retrait prévu le': 'retirement planned on',
  'Début': 'Start',
  'Fin': 'End',
  'à saisir : le compteur au 1er janvier': 'to enter: the odometer on January 1',
  'à saisir : le compteur au 31 décembre': 'to enter: the odometer on December 31',
  'Double-cliquez pour modifier la fiche': 'Double-click to edit the record',
  'Marque et modèle non précisés': 'Make and model not specified',
  'plaque': 'plate',
  'Acquis le': 'Acquired on',
  'Odomètre': 'Odometer',
  'Km de l’année': 'Km for the year',
  'd’affaires': 'business',
  'part': 'share',
  'La fin est inférieure au début : corrigez l’un des deux.': 'The end is lower than the start: correct one of them.',
  'Enregistrer l’odomètre': 'Save the odometer',
  'Ce véhicule n’était pas en service en': 'This vehicle was not in service in',
  ' : aucun odomètre à relever cette année-là.': ': no odometer to record that year.',
  'Modifier le véhicule': 'Edit the vehicle',
  'Inscrire un véhicule': 'Add a vehicle',
  'Nom (obligatoire)': 'Name (required)',
  'Ex. : Civic grise': 'E.g.: grey Civic',
  /* « Make » et non « Brand » (le mot du socle) : pour un véhicule, l anglais
     dit make and model — c est le libelle des formulaires d immatriculation. */
  'Marque': 'Make',
  'Modèle': 'Model',
  'Année du modèle': 'Model year',
  'Plaque': 'Licence plate',
  'Odomètre à l’acquisition': 'Odometer at acquisition',
  'Retiré le (vendu, remplacé)': 'Retired on (sold, replaced)',
  'Odomètre au retrait': 'Odometer at retirement',
  'Notes': 'Notes',
  "Un véhicule retiré reste au registre.": "A retired vehicle remains in the register.",
  '+ Inscrire le véhicule': '+ Add the vehicle',

  /* ── Changements ────────────────────────────────────────────────────────── */
  'Historique des changements': 'Change history',
  'Aucun changement inscrit': 'No change recorded',
  "Changement de véhicule : date et odomètres des deux véhicules.": "Vehicle change: date and odometer readings of both vehicles.",
  'Véhicule sortant': 'Outgoing vehicle',
  'Véhicule entrant': 'Incoming vehicle',
  'Motif': 'Reason',
  'aucun': 'none',
  'Enregistrer un changement': 'Record a change',
  'Votre rôle permet de consulter l’historique, pas d’y inscrire un changement.':
    'Your role lets you view the history, not record a change.',
  'Date du changement': 'Date of the change',
  'Aucun (premier véhicule)': 'None (first vehicle)',
  'Son odomètre ce jour-là': 'Its odometer that day',
  '— aucun (non remplacé) —': '— none (not replaced) —',
  'Motif (facultatif)': 'Reason (optional)',
  'Vente, fin de location, accident…': 'Sale, end of lease, accident…',
  '+ Inscrire le nouveau véhicule': '+ Add the new vehicle',
  'Enregistrer le changement': 'Record the change',
  
  /* ── Dépenses ───────────────────────────────────────────────────────────── */
  "Saisie : Dépenses, catégorie « Frais de véhicule à moteur » (ligne 9281).": "Entry: Expenses, category “Motor vehicle expenses” (line 9281).",
  'Aucune dépense de véhicule en': 'No vehicle expense in',
  "Aucune dépense de véhicule.": "No vehicle expenses.",
  'dépense sans part établie': 'expense without an established share',
  'dépenses sans part établie': 'expenses without an established share',
  "Odomètre incomplet : dépenses déclarées en entier.": "Odometer incomplete: expenses claimed in full.",
  'dépense non rattachée': 'expense not linked to a vehicle',
  'dépenses non rattachées': 'expenses not linked to a vehicle',
  "Sans véhicule : part globale appliquée.": "No vehicle: overall share applied.",
  'Dépenses de véhicule': 'Vehicle expenses',
  'Type de frais': 'Expense type',
  'Fournisseur / description': 'Supplier / description',
  'Montant (hors taxes)': 'Amount (before tax)',
  'Part': 'Share',
  'Odomètre de l’année incomplet : la dépense se déclare en entier.': 'The year’s odometer is incomplete: the expense is claimed in full.',
  'non établie': 'not established',
  'toujours 100 %': 'always 100%',
  'non rattachée': 'not linked',
  'non précisé': 'not specified',
  'Total de l’année': 'Total for the year',

  /* ── Bilan ──────────────────────────────────────────────────────────────── */
  "Odomètre de début d’année manquant (onglet Véhicules).": "Start-of-year odometer reading missing (Vehicles tab).",
  "Odomètre de fin d’année manquant (onglet Véhicules).": "End-of-year odometer reading missing (Vehicles tab).",
  "Odomètre de fin inférieur à celui du début.": "Ending odometer reading lower than the starting one.",
  "Kilométrage d’affaires supérieur au total. Part plafonnée à 100 %.": "Business mileage higher than the total. Share capped at 100%.",
  "Dépenses sans déplacement inscrit : part d’affaires non justifiée.": "Expenses with no recorded trip: business share not supported.",
  "Dépenses sans véhicule associé.": "Expenses with no associated vehicle.",
  'Non rattachées': 'Not linked',
  'Rien à déclarer pour': 'Nothing to claim for',
  "Aucun véhicule en service pour cette année.": "No vehicle in service for this year.",
  'manquant': 'missing',
  'Bilan': 'Summary',
  'Kilométrage': 'Mileage',
  'Odomètre au début': 'Odometer at start',
  'Odomètre à la fin': 'Odometer at end',
  'à établir': 'to establish',
  'Km d’affaires (registre)': 'Business km (logbook)',
  'Km personnels': 'Personal km',
  'Dépenses payées (hors taxes)': 'Expenses paid (before tax)',
  'Total des dépenses': 'Total expenses',
  'À déclarer': 'To claim',
  'Déductible — T2125 ligne 9281 / TP-80': 'Deductible — T2125 line 9281 / TP-80',
  'TPS payée': 'GST paid',
  'CTI admissibles — ligne 106': 'Eligible ITCs — line 106',
  'TVQ payée': 'QST paid',
  'RTI admissibles — ligne 206': 'Eligible ITRs — line 206',
  'À compléter avant de déclarer': 'To complete before filing',
  'point': 'item',
  'points': 'items',
  "Part non établie : dépenses déclarées en entier.": "Share not established: expenses claimed in full.",
  'Bilan complet.': 'Summary complete.',
  'Chaque part d’affaires est appuyée par l’odomètre et par le registre des déplacements.':
    'Every business share is supported by the odometer and by the trip log.',
  'Où reporter ces chiffres': 'Where to report these figures',
  'Fédéral — formulaire T2125, ligne 9281 « Frais de véhicule à moteur » : le déductible.':
    'Federal — form T2125, line 9281 “Motor vehicle expenses”: the deductible amount.',
  'Québec — formulaire TP-80, frais de véhicule à moteur : le même déductible.':
    'Quebec — form TP-80, motor vehicle expenses: the same deductible amount.',
  'Déclaration de TPS — ligne 106 : les CTI admissibles.': 'GST return — line 106: the eligible ITCs.',
  'Déclaration de TVQ — ligne 206 : les RTI admissibles.': 'QST return — line 206: the eligible ITRs.',
  'La règle': 'The rule',
  'Part d’affaires = km d’affaires de l’année ÷ km totaux à l’odomètre (ARC, guide T4002 ; Revenu Québec). Elle s’applique aux dépenses ET aux taxes récupérables.':
    'Business use = the year’s business km ÷ total km on the odometer (CRA guide T4002; Revenu Québec). It applies to the expenses AND to the recoverable taxes.',
  'Stationnement et péages d’affaires : 100 %': 'Business parking and tolls: 100%',
  ', hors de la répartition.': ', outside the allocation.',
  "La part d’affaires s’applique à la déclaration seulement.": "The business share applies to the tax return only.",

  /* ── Messages des gestes ────────────────────────────────────────────────── */
  'Kilomètres ou odomètre illisibles : des chiffres seulement.': 'Unreadable kilometres or odometer: digits only.',
  'Déplacement modifié.': 'Trip updated.',
  'Déplacement inscrit.': 'Trip logged.',
  'Il est daté d’une autre année : choisissez-la en haut pour le voir.': 'It is dated in another year: choose that year at the top to see it.',
  'Fiche du véhicule enregistrée.': 'Vehicle record saved.',
  'Véhicule inscrit. Saisissez maintenant son odomètre de l’année.': 'Vehicle added. Now enter its odometer for the year.',
  'Odomètre enregistré pour': 'Odometer saved for',
  'Changement enregistré : les dates et les odomètres des deux véhicules sont à jour.':
    'Change recorded: both vehicles’ dates and odometers are up to date.',
  'Déplacement retiré du registre.': 'Trip removed from the logbook.',
  'Véhicule retiré du registre.': 'Vehicle removed from the logbook.',
  'Les Dépenses s’ouvrent…': 'Opening Expenses…',
  'Modification abandonnée.': 'Edit cancelled.',
  'Déplacement ouvert en modification.': 'Trip opened for editing.',
  'Appuyez de nouveau sur Échap pour fermer sans enregistrer.': 'Press Esc again to close without saving.',
  'Une saisie est en cours : enregistrez-la ou videz le formulaire avant de fermer.':
    'An entry is in progress: save it or clear the form before closing.',

  /* ── La DPA (2026-10-02) ────────────────────────────────────────────────────
     DPA = CCA (capital cost allowance) ; FNACC = UCC (undepreciated capital
     cost) ; récupération = recapture ; perte finale = terminal loss ; IIA =
     AII (Accelerated Investment Incentive) — les termes du guide T4002. */
  'La DPA demandée dépasse le maximum permis pour l’année :': 'The CCA claimed exceeds the maximum allowed for the year:',
  'Montant de DPA illisible : des chiffres seulement.': 'Unreadable CCA amount: digits only.',
  'catégorie': 'class',
  'plafond inconnu': 'unknown limit',
  'saisi sur la fiche': 'entered on the record',
  'plafond de l’ARC': 'CRA limit',
  'dernier plafond connu, à confirmer': 'last known limit, to be confirmed',
  'Amortissement (DPA)': 'Capital cost allowance (CCA)',
  'Véhicule loué : pas de DPA. Les loyers se déclarent en frais de véhicule (type « Location »).':
    'Leased vehicle: no CCA. Lease payments are claimed as vehicle expenses (type “Leasing”).',
  'Coût d’achat manquant : saisissez le prix avant taxes et la date de mise en service (Modifier) pour calculer la DPA.':
    'Purchase cost missing: enter the price before tax and the date available for use (Edit) to calculate CCA.',
  'Coût en capital': 'Capital cost',
  'plafonné': 'capped',
  'plafond à confirmer': 'limit to confirm',
  'Aucune DPA en': 'No CCA in',
  'mise en service le': 'available for use on',
  'FNACC': 'UCC',
  'max.': 'max.',
  'Vendu : récupération de': 'Sold: recapture of',
  '(un revenu, ligne 8230)': '(income, line 8230)',
  'Vendu : perte finale de': 'Sold: terminal loss of',
  '(une déduction, ligne 9270)': '(a deduction, line 9270)',
  'DPA demandée': 'CCA claimed',
  "Vide : maximum admissible.": "Empty: maximum allowed.",
  'Appliquer': 'Apply',
  'Maximum': 'Maximum',
  'DPA déductible': 'Deductible CCA',
  'réduite': 'reduced',
  'Tableau de DPA': 'CCA schedule',
  'Plafond': 'Limit',
  'Mise en service': 'Available for use',
  'FNACC début': 'Opening UCC',
  'Ajout': 'Addition',
  'DPA max.': 'Max. CCA',
  'Règle': 'Rule',
  'Récupération / perte': 'Recapture / loss',
  'FNACC fin': 'Closing UCC',
  'La FNACC baisse de la DPA entière ; seule la part d’affaires se déduit. Une part non établie vaut 100 % en attendant l’odomètre.':
    'The UCC drops by the full CCA; only the business share is deducted. A share not yet established counts as 100% until the odometer is complete.',
  'Fermer': 'Close',
  'Tableau DPA': 'CCA schedule',
  'Automatique': 'Automatic',
  'Mode d’acquisition': 'Acquisition',
  'Achat': 'Purchase',
  'Location (crédit-bail)': 'Lease',
  'Un véhicule loué n’a pas de DPA : les loyers se déclarent comme frais de véhicule, dans les Dépenses, avec le type « Location (crédit-bail) ». Ils suivent la part d’affaires comme les autres frais.':
    'A leased vehicle has no CCA: lease payments are claimed as vehicle expenses, in Expenses, with the “Leasing” type. They follow the business share like the other expenses.',
  'Prix avant taxes': 'Price before tax',
  'Taxes non récupérées': 'Unrecovered taxes',
  'La TPS et la TVQ payées à l’achat qui n’ont PAS été demandées en CTI / RTI. Elles s’ajoutent au coût en capital.':
    'The GST and QST paid on purchase that were NOT claimed as ITCs / ITRs. They are added to the capital cost.',
  'Vide : la date d’acquisition. Elle décide de la règle de première année.':
    'Empty: the acquisition date. It decides the first-year rule.',
  'Catégorie': 'Class',
  'Voiture de tourisme': 'Passenger vehicle',
  'Zéro émission (catégorie 54)': 'Zero-emission (class 54)',
  'Plafond (facultatif)': 'Limit (optional)',
  'Le plafond de coût des catégories 10.1 et 54 pour l’année de mise en service. À saisir quand il est marqué « à confirmer ».':
    'The cost limit of classes 10.1 and 54 for the year the vehicle became available for use. Enter it when it is marked “to confirm”.',
  'Prix de vente': 'Sale price',
  'Plafond à confirmer.': 'Limit to confirm.',
  'Voiture de tourisme au-dessus du plafond : catégorie 10.1, coût ramené au plafond. Camionnette ou véhicule de travail : catégorie 10.':
    'Passenger vehicle above the limit: class 10.1, cost brought down to the limit. Van or work vehicle: class 10.',
  'Coût d’achat manquant : la DPA ne peut pas se calculer. Saisissez le prix avant taxes et la date de mise en service sur la fiche du véhicule (onglet Véhicules, Modifier).':
    'Purchase cost missing: CCA cannot be calculated. Enter the price before tax and the date available for use on the vehicle record (Vehicles tab, Edit).',
  'Le plafond de coût (catégorie 10.1 ou 54) de l’année de mise en service n’est pas connu avec certitude : le dernier plafond connu sert en attendant. Vérifiez-le auprès de l’ARC et saisissez-le sur la fiche du véhicule (champ « Plafond »).':
    'The cost limit (class 10.1 or 54) for the year the vehicle became available for use is not known for certain: the last known limit is used meanwhile. Check it with the CRA and enter it on the vehicle record (“Limit” field).',
  'Vue du bilan': 'Summary view',
  'Dépenses et kilométrage': 'Expenses and mileage',
  'DPA déductible — ligne 9936': 'Deductible CCA — line 9936',
  'location — sans DPA': 'lease — no CCA',
  'coût manquant': 'cost missing',
  'à confirmer': 'to confirm',
  'FNACC au début': 'Opening UCC',
  'Ajout de l’année': 'Addition for the year',
  'DPA maximale': 'Maximum CCA',
  'DPA déductible — T2125 ligne 9936 / TP-80': 'Deductible CCA — T2125 line 9936 / TP-80',
  'Récupération — un revenu, ligne 8230': 'Recapture — income, line 8230',
  'Perte finale — ligne 9270': 'Terminal loss — line 9270',
  'FNACC à la fin (reportée)': 'Closing UCC (carried forward)',
  'T2125, ligne 9936 « Déduction pour amortissement » : la DPA déductible (le détail va à la partie de la DPA du formulaire).':
    'T2125, line 9936 “Capital cost allowance”: the deductible CCA (the details go in the CCA part of the form).',
  'T2125, ligne 8230 « Autres revenus » : la récupération d’amortissement.': 'T2125, line 8230 “Other income”: the recapture of CCA.',
  'T2125, ligne 9270 « Autres dépenses » : la perte finale.': 'T2125, line 9270 “Other expenses”: the terminal loss.',
  'Les règles de la DPA': 'CCA rules',
  'Taux de 30 % dégressif sur la FNACC (catégories 10, 10.1 et 54).': '30% declining balance on the UCC (classes 10, 10.1 and 54).',
  'Première année selon la mise en service : demi-année avant le 21 nov. 2018 et dès 2028 ; × 1,5 de 2019 à 2023 ; sans demi-année de 2024 à 2027 (catégorie 54 : 100 %, 75 %, puis 55 %).':
    'First year depends on when it became available for use: half-year rule before Nov. 21, 2018 and from 2028; × 1.5 from 2019 to 2023; no half-year rule from 2024 to 2027 (class 54: 100%, 75%, then 55%).',
  'Catégorie 10.1 : voiture de tourisme au-dessus du plafond — coût ramené au plafond, une catégorie par véhicule, ni récupération ni perte finale ; la moitié de la DPA l’année de la vente.':
    'Class 10.1: passenger vehicle above the limit — cost brought down to the limit, one class per vehicle, no recapture and no terminal loss; half the CCA in the year of sale.',
  'Seule la part d’affaires se déduit ; la FNACC baisse de la DPA entière. Un véhicule loué n’a pas de DPA : ses loyers sont des frais de véhicule.':
    'Only the business share is deducted; the UCC drops by the full CCA. A leased vehicle has no CCA: its lease payments are vehicle expenses.',
  'Montant illisible : des chiffres seulement.': 'Unreadable amount: digits only.',
  'DPA ramenée au maximum pour': 'CCA set back to the maximum for',
  'DPA demandée enregistrée pour': 'CCA claimed saved for',

  /* ── Les marques et modèles (2026-10-02) — la liste de la NHTSA ──────────── */
  'Le service de la NHTSA est injoignable : vérifiez la connexion Internet, puis réessayez. La liste actuelle reste en place.':
    'The NHTSA service cannot be reached: check the Internet connection, then try again. The current list stays in place.',
  'La NHTSA n’a pas rendu de liste exploitable. La liste actuelle reste en place ; réessayez plus tard.':
    'The NHTSA did not return a usable list. The current list stays in place; try again later.',
  "Enregistrement refusé par le serveur. Réessayez.": "Save refused by the server. Try again.",
  'Année du modèle invalide : quatre chiffres.': 'Invalid model year: four digits.',
  'Votre rôle ne permet pas de mettre la liste à jour.': 'Your role does not allow updating the list.',
  "Délai dépassé. Rouvrez la fiche pour vérifier.": "Timed out. Reopen the record to check.",
  'Autre…': 'Other…',
  'Marque (autre)': 'Make (other)',
  'La marque, en toutes lettres': 'The make, spelled out',
  'Le modèle, en toutes lettres': 'The model, spelled out',
  '— d’abord la marque —': '— choose the make first —',
  'Modèle (autre)': 'Model (other)',
  'NHTSA, modèles': 'NHTSA, models',
  'NHTSA, année la plus proche :': 'NHTSA, nearest year:',
  'Liste de base': 'Built-in list',
  'mise à jour le': 'updated on',
  "Met à jour les marques et modèles (NHTSA).": "Updates makes and models (NHTSA).",
  'Mise à jour en cours… (jusqu’à 30 s)': 'Updating… (up to 30 s)',
  '↻ Mettre à jour la liste': '↻ Update the list',
  'Mise à jour de la liste des modèles…': 'Updating the model list…',
  'modèles de': 'models from',
  'marques pour': 'makes for',
  'marque sans réponse :': 'make did not answer:',
  'marques sans réponse :': 'makes did not answer:',
  'Laissé vide, le nom proposé en gris sera retenu.': 'If left empty, the name suggested in grey will be used.',

  /* ── L odometre calcule, et les tableaux B / C (2026-10-02) ───────────── */
  'odomètre': 'odometer',
  'Odomètre au départ': 'Odometer at departure',
  'Dernier odomètre connu de ce véhicule — modifiez-le au besoin.': 'Last known odometer of this vehicle — change it if needed.',
  'Prix de détail suggéré (location)': 'Manufacturer’s suggested list price (lease)',
  'Le prix de détail suggéré par le fabricant, avant taxes.': 'The manufacturer’s suggested list price, before tax.',
  'Sert au plafond de location (tableau C) d’une voiture de tourisme.': 'Used for the lease limit (chart C) of a passenger vehicle.',
  'Voiture de tourisme : la part comprend le plafond des intérêts (tableau B) ou de la location (tableau C).':
    'Passenger vehicle: the share includes the interest limit (chart B) or the lease limit (chart C).',
  'Voiture de tourisme louée sans prix de détail suggéré : le troisième plafond du tableau C ne peut pas se calculer. Saisissez-le sur la fiche du véhicule (Mode : Location).':
    'Leased passenger vehicle without a suggested list price: the third limit of chart C cannot be calculated. Enter it on the vehicle record (Acquisition: Lease).',
  'Voiture de tourisme : les intérêts (tableau B) et la location (tableau C) sont plafonnés ; seule la part admissible, × la part d’affaires, va à la ligne 9281. Un camion ou une camionnette n’a pas ces plafonds.':
    'Passenger vehicle: interest (chart B) and lease costs (chart C) are capped; only the eligible part, × the business share, goes to line 9281. A truck or van has no such limits.',

  /* ── La clôture automatique de l odomètre au 31 décembre (2026-10-02) ──── */
  'clôture automatique': 'automatic year-end close',
  "Relevé automatique au 31 décembre. À vérifier.": "Automatic reading on December 31. To be checked.",
  'auto · 31 déc.': 'auto · Dec 31',
  "Relevé automatique au 31 décembre, modifiable. Gris : valeur déduite.": "Automatic reading on December 31, editable. Grey: derived value.",
  'Rien à enregistrer : les deux relevés sont inchangés.': 'Nothing to save: both readings are unchanged.',
  'prix de détail suggéré manquant': 'suggested list price missing',
  'Tableau B — intérêts (voiture de tourisme)': 'Chart B — interest (passenger vehicle)',
  'Intérêts payés': 'Interest paid',
  'Plafond mensuel': 'Monthly limit',
  'Jours dans l’année': 'Days in the year',
  'Plafond de l’année (mensuel × jours ÷ 30)': 'Limit for the year (monthly × days ÷ 30)',
  'Intérêts admissibles': 'Eligible interest',
  'Tableau C — location (voiture de tourisme)': 'Chart C — lease (passenger vehicle)',
  'Loyers payés': 'Lease payments made',
  'Jours de bail dans l’année': 'Lease days in the year',
  'Plafond (mensuel × jours ÷ 30)': 'Limit (monthly × days ÷ 30)',
  'Plafond selon le prix de détail suggéré': 'Limit based on the suggested list price',
  'prix': 'price',
  'Location admissible (le moindre des trois)': 'Eligible lease costs (the least of the three)',
  'Plafonds B / C': 'Limits B / C',
  'Le calcul : vue « Plafonds B / C ».': 'The calculation: “Limits B / C” view.',
  // 2026-10-15 : confirmations en boîte à part.
  'Supprimer le déplacement': 'Delete the trip',
  'Le déplacement': 'The trip',
  'du': 'on',
  'sera retiré définitivement du registre, et ses kilomètres ne compteront plus dans le calcul de l’usage d’affaires. Cette action est irréversible.': 'will be permanently removed from the log, and its kilometres will no longer count toward business use. This action cannot be undone.',
  'Supprimer le véhicule': 'Delete the vehicle',
  'Le véhicule': 'The vehicle',
  'sera retiré définitivement du registre. Cette action est irréversible.': 'will be permanently removed from the register. This action cannot be undone.',

  /* ── LA REFONTE DE LA COMPTABILITE (2026-10-16) ─────────────────────────
     ⚠ « Exercice » = l annee comptable : « Fiscal year ». « point(s) à
     compléter » suit « point » = « item » (plus haut). */
  'Onglets du registre': 'Register tabs',
  'Exercice': 'Fiscal year',
  'à compléter': 'to complete',
  'Complet': 'Complete',
  'détail dans l’onglet Bilan fiscal': 'details in the Tax summary tab',
  'sur': 'of',
  "Fiche supprimée par un autre utilisateur. Liste actualisée.": "Record deleted by another user. List refreshed.",
  ": conservation obligatoire. Inscrivez une date de retrait.": ": must be kept. Enter a retirement date.",
};
