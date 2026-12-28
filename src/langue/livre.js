'use strict';

/*
 * LIVRE DE COMPTES — les deux langues (#128, phase 2)
 * =============================================================================
 * ⚠⚠ LE VOCABULAIRE COMPTABLE EST FIXE, PAS LIBRE. Cet ecran sera lu par un
 * comptable ; un terme invente lui fait chercher ce qu on a voulu dire. Les
 * equivalences retenues sont celles des normes canadiennes (NCECF / ASPE) et de
 * l ARC — les memes que `impot.js` et `langue/comptabilite.js` :
 *
 *   ecriture (de journal)     = journal entry
 *   partie double             = double entry
 *   journal                   = journal          (le livre chronologique)
 *   grand livre               = general ledger
 *   balance de verification   = trial balance    (PAS << verification balance >>)
 *   bilan                     = balance sheet    (PAS << balance >> tout court :
 *                               en anglais << balance >> designe un SOLDE)
 *   debit / credit            = debit / credit
 *   solde                     = balance
 *   actif / passif            = assets / liabilities
 *   capitaux propres          = owner's equity   (entreprise individuelle ; pour
 *                               une societe ce serait << shareholders' equity >>)
 *   apport / retrait          = contribution / drawings
 *   contre-passation          = reversing entry
 *   solde d ouverture         = opening balance
 *   resultat de l exercice    = net income for the year
 *   cout des marchandises     = cost of goods sold
 *
 * ⚠ << Balance >> EST UN FAUX AMI, ET C EST LE PIEGE PRINCIPAL DE CE FICHIER.
 * En francais c est un ETAT (la balance de verification) ; en anglais c est un
 * SOLDE. << Balance >> seul, en anglais, ferait lire << solde >> la ou l ecran
 * montre un etat, et l onglet ne voudrait plus rien dire.
 *
 * ⚠⚠ LES NOMS DE COMPTES NE SONT PAS ICI, ET C EST VOULU. Le plan comptable est
 * DEDUIT des categories de depenses, cote site (`GrandLivre.plan()`), et voyage
 * avec les chiffres. Les recopier ici ferait DEUX listes : le jour ou une
 * categorie change de nom, le livre afficherait encore l ancienne, et le solde
 * serait rattache a un compte qui ne correspond plus a rien qu on voit.
 *
 * ⚠ ON NE TRADUIT QUE CE QUI SE LIT. Aucune valeur enregistrable n entre ici —
 * ni un code de compte, ni un libelle d ecriture saisi par la personne.
 */

module.exports = {
  'mouvement': 'entry',
  'mouvements': 'entries',
  'Aucun mouvement.': 'No entries.',
  'Fermer': 'Close',
  '‹ Précédent': '‹ Previous',
  'Suivant ›': 'Next ›',
  'Page': 'Page',
  'point': 'point',
  'points': 'points',
  /* ── Titre et cadre ─────────────────────────────────────────────────────── */
  'Livre de comptes — Administration Sandriza': 'General ledger — Sandriza Administration',
  'Livre de comptes': 'General ledger',
  'Chargement en cours': 'Loading',
  'Livre indisponible': 'Ledger unavailable',

  /* ── Les refus, mot pour mot ────────────────────────────────────────────── */
  "Session requise. Connectez-vous dans la fenêtre principale.": "Session required. Sign in from the main window.",
  'Votre rôle ne donne pas accès au livre de comptes.':
    'Your role does not give access to the general ledger.',
  "Module indisponible. Actualisez la fenêtre principale (Ctrl+R).": "Module unavailable. Refresh the main window (Ctrl+R).",
  'La fenêtre principale ne répond pas.': 'The main window is not responding.',
  'La fenêtre principale n’a pas répondu à temps.': 'The main window did not respond in time.',
  "Mise à jour de l’application requise.": "Application update required.",
  'L’écriture envoyée n’a pas la forme attendue.': 'The entry sent does not have the expected shape.',
  'L’opération a échoué.': 'The operation failed.',
  'Erreur inattendue (': 'Unexpected error (',
  'Erreur imprévue — réessayez ; si elle revient, transmettez ce code : ': 'Unexpected error — try again; if it persists, pass on this code: ',

  /* ── Onglets et barre d’outils ──────────────────────────────────────────── */
  'Journal': 'Journal',
  'Grand livre': 'General ledger',
  /* ⚠ PAS << Balance >> : en anglais ce mot designe un SOLDE, pas un etat. */
  'Balance': 'Trial balance',
  'Bilan': 'Balance sheet',
  'Écritures manuelles': 'Manual entries',
  'Exercice': 'Fiscal year',
  'Exercice financier à afficher': 'Fiscal year to display',
  '1er janv. au 31 déc.': 'Jan 1 to Dec 31,',
  'Nouvelle écriture': 'New entry',

  /* ── Le rapprochement — le contrôle en haut de l’écran ──────────────────── */
  'Contrôle impossible': 'Check impossible',
  "Comparaison indisponible.": "Comparison not available.",
  'Les deux moteurs concordent': 'Both engines agree',
  'Résultat du livre': 'Ledger result',
  '= résultat des rapports': '= reports result',
  '+ écritures manuelles': '+ manual entries',
  'LES DEUX MOTEURS DIVERGENT': 'THE TWO ENGINES DISAGREE',
  'Livre': 'Ledger',
  'Rapports': 'Reports',
  'écart': 'variance',
  "Écart détecté. Chiffres à valider.": "Difference detected. Figures to be confirmed.",

  /* ── Les avertissements ─────────────────────────────────────────────────── */
  "Limites": "Limits",
  'Aucun solde d’ouverture.': 'No opening balance.',
  'La boutique n’a jamais enregistré l’encaisse ni le stock de départ : le livre part de zéro. L’encaisse affiche':
    'The shop never recorded the opening cash or inventory: the ledger starts from zero. Cash shows',
  'un négatif qui n’existe pas dans la réalité.': 'a negative amount that does not exist in reality.',
  'Une seule écriture manuelle d’ouverture, une fois, et tout le reste devient juste.':
    'A single manual opening entry, once, and everything else becomes correct.',
  'unité(s) vendue(s) sans coût d’acquisition connu : leur sortie de stock n’est PAS écrite, et la marge est incomplète.':
    'unit(s) sold with no known acquisition cost: their removal from inventory is NOT recorded, and the margin is incomplete.',
  "Frais d’encaissement non importés pour cet exercice.": "Processing fees not imported for this fiscal year.",
  "Frais d’encaissement inscrits en une écriture au 31 décembre.": "Processing fees recorded as one entry on December 31.",
  'commande(s) dont le total enregistré diffère de quelques cents de la somme de ses composantes (arrondi de la caisse). L’écriture est équilibrée par construction ; aucun total du livre n’en dépend.':
    'order(s) whose recorded total differs by a few cents from the sum of its components (checkout rounding). The entry balances by construction; no ledger total depends on it.',
  'ligne(s) posée(s) sur un compte absent du plan.': 'line(s) posted to an account missing from the chart of accounts.',
  "Écritures absentes des comptes. Correction requise.": "Entries missing from the accounts. Correction required.",
  'La balance ne balance pas': 'The trial balance does not balance',
  'Une écriture bancale a franchi le contrôle : signalez-le.': 'An unbalanced entry got past the check: please report it.',
  'écriture(s) refusée(s) parce qu’elles ne s’équilibraient pas. Elles ne sont dans aucun total.':
    'entry(ies) refused because they did not balance. They are in no total.',

  /* ── Le journal ─────────────────────────────────────────────────────────── */
  'Vente': 'Sale',
  'Coût des marchandises': 'Cost of goods sold',
  'Remboursement': 'Refund',
  'Retour au stock': 'Return to inventory',
  'Dépense': 'Expense',
  'Frais d’encaissement': 'Processing fees',
  'Écriture manuelle': 'Manual entry',
  'Aucune écriture pour cet exercice.': 'No entries for this fiscal year.',
  'Journal de l’exercice': 'Journal for the year',
  'dérivée(s)': 'derived',
  'manuelle(s)': 'manual',
  'Date': 'Date',
  'Libellé / compte': 'Description / account',
  'Débit': 'Debit',
  'Crédit': 'Credit',
  'écriture(s)': 'entry(ies)',
  'écriture': 'entry',
  'écritures': 'entries',
  'dérivée': 'derived',
  'dérivées': 'derived',
  'manuelle': 'manual',
  'manuelles': 'manual',
  "unité vendue sans coût d’acquisition : marge incomplète.": "unit sold without acquisition cost: incomplete margin.",
  "unités vendues sans coût d’acquisition : marge incomplète.": "units sold without acquisition cost: incomplete margin.",
  "commande avec écart d’arrondi, sans effet sur les totaux.": "order with a rounding difference, no effect on totals.",
  "commandes avec écart d’arrondi, sans effet sur les totaux.": "orders with a rounding difference, no effect on totals.",
  'ligne posée sur un compte absent du plan.': 'line posted to an account missing from the chart of accounts.',
  'lignes posées sur un compte absent du plan.': 'lines posted to an account missing from the chart of accounts.',
  "Écriture absente des comptes. Correction requise.": "Entry missing from the accounts. Correction required.",
  "écriture non équilibrée, exclue des totaux.": "unbalanced entry, excluded from totals.",
  "écritures non équilibrées, exclues des totaux.": "unbalanced entries, excluded from totals.",

  /* ── Le grand livre ─────────────────────────────────────────────────────── */
  'Actif': 'Assets',
  'Passif': 'Liabilities',
  'Capitaux propres': 'Owner’s equity',
  'Produits': 'Revenue',
  'Charges': 'Expenses',
  'Aucun compte mouvementé pour cet exercice.': 'No account had activity this fiscal year.',
  'Compte': 'Account',
  'Solde': 'Closing balance',
  'ligne': 'line',
  'Replier': 'Collapse',
  'Détail': 'Detail',

  /* ── La balance de vérification ─────────────────────────────────────────── */
  'Verdict': 'Verdict',
  'Équilibrée': 'Balanced',
  'DÉSÉQUILIBRÉE': 'OUT OF BALANCE',
  'Total des débits': 'Total debits',
  'Total des crédits': 'Total credits',
  'Balance de vérification': 'Trial balance',
  'Totaux': 'Totals',

  /* ── Le bilan ───────────────────────────────────────────────────────────── */
  'Total': 'Total',
  'Résultat de l’exercice': 'Net income for the year',
  'L’équation': 'The equation',
  "Contrôle d’équilibre du journal.": "Journal balance check.",

  /* ── Les écritures manuelles ────────────────────────────────────────────── */
  '— choisir un compte —': '— choose an account —',
  'Libellé': 'Description',
  'Apport du propriétaire, amortissement, retrait…': 'Owner contribution, amortization, drawings…',
  'Ajouter une ligne': 'Add a line',
  'Enregistrer l’écriture': 'Save entry',
  'Annuler': 'Cancel',
  "Débits et crédits doivent être égaux.": "Debits and credits must be equal.",
  'Aucune écriture manuelle pour cet exercice.': 'No manual entries for this fiscal year.',
  "Apports, retraits, prêts, amortissement et ajustements comptables.": "Contributions, withdrawals, loans, depreciation and accounting adjustments.",
  'Supprimer': 'Delete',
  'Confirmer': 'Confirm',
  'Une écriture en partie double garde au moins deux lignes.': 'A double-entry record keeps at least two lines.',
  'Écriture enregistrée.': 'Entry saved.',
  'Écriture supprimée.': 'Entry deleted.',

  /* ── L'impression (#128, volet 3/n) ─────────────────────────────────────
     ⚠ L'intitulé du bouton se COMPOSE : « Imprimer » + le nom du document de
     l'onglet. Les quatre noms sont donc en MINUSCULE et avec leur article —
     « Imprimer le grand livre », « Imprimer la balance ». En anglais l'article
     disparaît, et c'est normal : « Print the general ledger » se dit « Print
     general ledger ». Traduire mot à mot aurait donné « Print the balance »,
     qui se lit « imprimer LE SOLDE ». */
  'Imprimer': 'Print',
  'le journal': 'journal',
  'le grand livre': 'general ledger',
  'la balance': 'trial balance',
  'le bilan': 'balance sheet',
  'Le document s’ouvre dans la fenêtre principale…': 'The document is opening in the main window…',
  'Document ouvert dans la fenêtre principale.': 'Document opened in the main window.',

  /* ── LA BALANCE, LE JOURNAL ET LES EN-TETES (2026-09-18) ─────────────────
     ⚠ PLUSIEURS DE CES TEXTES SONT DES MOITIES DE PHRASE, et c est voulu : un
     MONTANT ou une DATE s intercale, et un nombre ne traverse pas le
     dictionnaire. << La balance ne balance pas — écart >> est suivi du montant,
     puis de << . Une écriture bancale… >>. Les recoller ici obligerait a mettre
     le nombre dans la traduction, donc a traduire une donnee.
     ⚠ Les en-tetes voyagent PAR LIGNE, comme la page les ecrit — jamais coupes
     en mots isoles, qui entreraient en conflit avec d autres fenetres. */
  '· Rapports': '· Reports',
  '· écart': '· off by',
  '— un négatif qui n’existe pas dans la réalité.':
    '— a negative that does not exist in reality.',
  'La balance ne balance pas — écart': 'The trial balance does not balance — off by',
  '. Une écriture bancale a franchi le contrôle : signalez-le.':
    '. An unsound entry got past the check: please report it.',
  'Journal de l’exercice —': 'Journal for the financial year —',
  'dérivée(s) ·': 'derived ·',
  'Date Libellé / compte': 'Date Description / account',
  'Débit Crédit': 'Debit Credit',
  'Compte Débit': 'Account Debit',
  'Crédit Solde': 'Credit Balance',
  'Compte Débit Crédit': 'Account Debit Credit',
  '+ Capitaux propres': '+ Equity',

  /* ── L'IGRF (2026-10-03) — en anglais, c'est le GIFI de l'ARC
     (General Index of Financial Information). ── */
  'IGRF': 'GIFI',
  'Exporter le tableau (.csv)': 'Export the table (.csv)',
  'Fichier d’import IGRF': 'GIFI import file',
  'Le tableau IGRF': 'The GIFI table',
  'Le fichier d’import IGRF': 'The GIFI import file',
  'IGRF indisponible': 'GIFI unavailable',
  'Le site n’a pas rendu l’IGRF : mettez la boutique à jour, puis rouvrez cette fenêtre.':
    'The site did not return the GIFI: update the store, then reopen this window.',
  'Code': 'Code',
  'Poste': 'Item',
  'Montant': 'Amount',
  '9999 — bénéfice net': '9999 — net income',
  'égale le résultat du livre': 'equals the ledger’s net income',
  'DIFFÈRE du livre :': 'DIFFERS from the ledger:',
  '2599 — total de l’actif': '2599 — total assets',
  'égale 3585, passif et capital': 'equals 3585, liabilities and capital',
  'DIFFÈRE de 3585 :': 'DIFFERS from 3585:',
  'aucun code IGRF : ce solde manque au fichier.': 'no GIFI code: this balance is missing from the file.',
  'État des résultats': 'Income statement',
  'Charges d’exploitation': 'Operating expenses',
  'À savoir avant de l’envoyer': 'Before you send it',
  'Montants comptables : repas à 100 %, véhicule au montant payé. Les 50 %, la part d’affaires et la DPA vont dans la déclaration.':
    'Accounting amounts: meals at 100%, vehicle at the amount paid. The 50% limit, business-use share and CCA go in the tax return.',
  'Entreprise individuelle : capital en 3551 à 3585 (série des associés), retraits négatifs en 3553.':
    'Sole proprietorship: capital in 3551 to 3585 (the partners’ series), drawings negative in 3553.',
  // 2026-10-15 : confirmations en boîte à part.
  'Supprimer l’écriture': 'Delete entry',
  'L’écriture manuelle': 'The manual entry',
  'sera supprimée définitivement du livre de comptes. Les soldes et les états financiers de l’exercice seront recalculés sans elle. Cette action est irréversible.': 'will be permanently deleted from the ledger. The balances and financial statements for the fiscal year will be recalculated without it. This action cannot be undone.',
  // 2026-10-25, audit : contrôles hors tuiles, montants lus en entier.
  'Un contrôle IGRF diverge : le fichier d’import reste bloqué tant que l’écart n’est pas expliqué.':
    'A GIFI check does not match: the import file stays blocked until the difference is explained.',
  'Verdict :': 'Verdict:',
  'Montant illisible à la ligne': 'Unreadable amount on line',
  'Tapez par exemple 1 200,50.': 'Type, for example, 1,200.50.',
  "L’encaisse affiche": "Cash shows",
  "Une écriture d’ouverture est requise.": "An opening entry is required.",
};
