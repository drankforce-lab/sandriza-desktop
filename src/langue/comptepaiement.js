'use strict';

/*
 * COMPTE DE PAIEMENT — les deux langues (#118)
 * =============================================================================
 * ⚠⚠ « Solde » SE TRADUIT PAR « Balance », ET « Balance » NE SE TRADUIT PAS PAR
 * « Balance ». C est le faux ami releve au livre de comptes (#128) : en anglais
 * comptable, << balance >> veut dire un SOLDE, et la balance des comptes se dit
 * << trial balance >>. Ici il n y a que des soldes, donc << balance >> partout —
 * mais la regle doit rester ecrite, parce que c est en la croyant evidente qu on
 * se trompe.
 *
 * ⚠ « Frais retenus » = les frais de traitement qu on NE REND PAS lors d un
 * remboursement. « Retained », pas « withheld » : rien n est retenu a quelqu un,
 * c est une somme qui reste acquise.
 *
 * ⚠ « Dépôt à la banque » = le versement du processeur vers le compte bancaire.
 * << Deposit >> et non << payout >> : le mot doit dire ce que la personne voit
 * sur son releve bancaire, pas le mot du fournisseur.
 *
 * ⚠ Les REFERENCES, les codes et les mois (2026-03) sont des DONNEES : ils ne
 * passent pas par ici.
 */

module.exports = {
  /* ── LA FENETRE ─────────────────────────────────────────────────────────── */
  'Compte de paiement — Administration Sandriza': 'Payment account — Sandriza Administration',
  'Compte de paiement': 'Payment account',
  'Année du compte': 'Account year',
  'Chargement en cours': 'Loading',
  'Chargement…': 'Loading…',
  'Imprimer le relevé': 'Print the statement',
  '⧉ Détacher': '⧉ Detach',
  'Ouvrir cet écran dans sa propre fenêtre': 'Open this screen in its own window',
  '⚓ Ancrer': '⚓ Dock',
  'Ramener cet écran dans la fenêtre principale': 'Bring this screen back into the main window',

  /* ── LES MOTIFS DE REFUS ────────────────────────────────────────────────── */
  'Aucune session ouverte dans l’application. Connectez-vous dans la fenêtre principale.':
    'No session open in the application. Sign in from the main window.',
  'Votre rôle ne donne pas accès aux paiements.': 'Your role does not give access to payments.',
  'Le compte de paiement n’est pas prêt dans la fenêtre principale.':
    'The payment account is not ready in the main window.',
  'La fenêtre principale ne répond pas.': 'The main window is not responding.',
  'La fenêtre principale n’a pas répondu à temps.': 'The main window did not answer in time.',
  'Cette version de l’application ne connaît pas cette opération.':
    'This version of the application does not know this operation.',
  'L’opération a échoué.': 'The operation failed.',
  'Erreur inattendue (': 'Unexpected error (',
  'Erreur imprévue — réessayez ; si elle revient, transmettez ce code : ': 'Unexpected error — try again; if it persists, pass on this code: ',

  /* ── LES CINQ NATURES DE MOUVEMENT ──────────────────────────────────────── */
  'Vente': 'Sale',
  'Frais de traitement': 'Processing fee',
  'Remboursement': 'Refund',
  'Frais retenus': 'Fees retained',
  'Dépôt à la banque': 'Deposit to bank',

  /* ── LES AVIS, ET C EST LA QUE L ECRAN DIT LA VERITE SUR LUI-MEME ───────── */
  'Aucun dépôt n’est enregistré pour cette année. Les dépôts se saisissent à la Conciliation bancaire — tant qu’ils manquent, le solde ci-dessous compte comme détenu par le processeur de l’argent qui est peut-être déjà à la banque.':
    'No deposit is recorded for this year. Deposits are entered in Bank reconciliation — until they are, the balance below counts as held by the processor money that may already be in the bank.',
  'Le solde du fil et le total par nature ne concordent pas — écart de ':
    'The running balance and the totals by type do not agree — difference of ',
  '. Un mouvement manque, ou un signe est faux.': '. A movement is missing, or a sign is wrong.',
  'Bac à sable : ces chiffres ne sont pas ceux de la production.':
    'Sandbox: these figures are not the production ones.',
  'Aucune transaction en cache pour cette année. Ouvrez « Paiements reçus » et chargez-les — cet écran ne va pas chercher les données lui-même.':
    'No transactions cached for this year. Open “Square payments” and load them — this screen does not fetch the data itself.',

  /* ── LES TUILES ─────────────────────────────────────────────────────────── */
  'Solde chez le processeur': 'Balance held by the processor',
  'Ventes': 'Sales',
  'Remboursements': 'Refunds',
  'Déposé à la banque': 'Deposited to bank',

  /* ── LE FIL ─────────────────────────────────────────────────────────────── */
  'Mouvements': 'Movements',
  'Aucun mouvement pour cette année.': 'No movement for this year.',
  'Du plus ancien au plus récent. Une vente donne deux lignes : le brut entre, les frais sortent.':
    'Oldest first. A sale yields two lines: the gross comes in, the fee goes out.',
  '(date illisible)': '(unreadable date)',
  'Date': 'Date',
  'Nature': 'Type',
  'Référence': 'Reference',
  'Détail': 'Detail',
  'Effet': 'Change',
  'Solde': 'Balance',

  /* ── LES RELEVES PAR MOIS ───────────────────────────────────────────────── */
  'Par mois': 'By month',
  'Mois': 'Month',
  'Frais': 'Fees',
  'Dépôts': 'Deposits',
  'Variation': 'Net change',

  /* ── LA REFONTE DE LA COMPTABILITE (2026-10-16) ─────────────────────────
     ⚠ « Exercice » = l annee comptable : « Fiscal year ». Les pastilles
     d avis sont COURTES ; leur texte complet reste plus haut, inchange. */
  'Le compte Square, comme un relevé bancaire': 'The Square account, read like a bank statement',
  'Exercice': 'Fiscal year',
  'Solde incomplet — aucun dépôt saisi': 'Incomplete balance — no deposit entered',
  'Écart dans le solde :': 'Balance discrepancy:',
  'Bac à sable': 'Sandbox',
  'Aucune transaction en cache': 'No cached transactions',
  'Ventes entrées': 'Sales in',
  'brut des paiements': 'gross of payments',
  'Frais et remboursements': 'Fees and refunds',
  'frais': 'fees',
  'remboursements': 'refunds',
  'frais retenus': 'fees retained',
  'Dépôts vers la banque': 'Deposits to bank',
  'virés au compte d’entreprise': 'transferred to the business account',
  'variation de l’exercice': 'net change for fiscal year',
  'Les autres mois de l’exercice n’ont aucun mouvement.': 'The other months of the fiscal year have no movement.',

  /* ── LES EN-TETES GROUPES ET L AVERTISSEMENT D ECART (2026-09-18) ────────
     ⚠ Les en-tetes voyagent PAR LIGNE, comme la page les ecrit. Les couper en
     mots isoles ferait des entrees (<< Date >>, << Solde >>) que d autres
     fenetres traduisent deja, et un dictionnaire qui se contredit d un ecran a
     l autre est pire qu un texte non traduit : on ne sait plus lequel fait foi.
     ⚠ La phrase d ecart se termine SANS son nombre : il est ajoute apres, et il
     ne se traduit pas. */
  'Le solde du fil et le total par nature ne concordent pas — écart de':
    'The running balance and the total by type do not agree — off by',
  'Date Nature Référence': 'Date Type Reference',
  'Détail Effet Solde': 'Detail Effect Balance',
  'Mois Ventes': 'Month Sales',
  'Frais Remboursements': 'Fees Refunds',
  'Dépôts Variation': 'Deposits Net change',
  // 2026-11-22
  'Estimé d’après les commandes': 'Estimated from orders',
  'Ventes et remboursements d’après les commandes de la boutique ; frais estimés (2,9 % + 0,30 $). Chargez les transactions dans « Paiements reçus » pour les montants exacts de Square.': 'Sales and refunds from the shop’s orders; fees estimated (2.9% + $0.30). Load the transactions in “Payments received” for Square’s exact amounts.',
};
