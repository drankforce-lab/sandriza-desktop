'use strict';

/*
 * FICHE FOURNISSEUR — les deux langues
 * =============================================================================
 * ⚠⚠ ON NE TRADUIT QUE CE QUI SE LIT. Le NOM du fournisseur, son adresse, ses
 * notes et ses categories choisies sont de la DONNEE : ils restent tels qu ils
 * ont ete saisis. Les valeurs des categories (`robes`, `hauts`) et les delais
 * (`1-2 semaines`) partent dans la base — `banc-langue-donnees` refuserait de
 * les voir ici.
 *
 * ⚠ « Actif Inactif » est le couple d etiquettes de l interrupteur, ecrit d un
 * bloc dans le gabarit : on le traduit d un bloc aussi.
 */

module.exports = {
  'Fournisseur — Administration Sandriza': 'Supplier — Sandriza Administration',
  'Fournisseur': 'Supplier',
  'Nouveau fournisseur': 'New supplier',
  'Modifier le fournisseur': 'Edit supplier',
  'Formulaire indisponible': 'Form unavailable',
  'Fiche indisponible': 'Record unavailable',
  'Enregistrement bloqué : cette fiche est ouverte ailleurs.':
    'Saving blocked: this record is open elsewhere.',

  /* ── LES CHAMPS ─────────────────────────────────────────────────────────── */
  'Nom du fournisseur': 'Supplier name',
  'Site web': 'Website',
  'Code postal': 'Postal code',
  'Catégories fournies': 'Categories supplied',
  'Délai de livraison moyen': 'Average lead time',
  'Actif Inactif': 'Active Inactive',
  /* ⚠ « internes » = qui ne sortent pas de la boutique. « Internal notes » le
     dit ; « Private notes » laisserait croire a une note personnelle. */
  'Notes internes': 'Internal notes',

  /* ── CE QUE LA BOITE DE REPRISE ANNONCE ─────────────────────────────────── */
  /* ⚠ Ces deux-la se glissent DANS « {…} a ete laissee en cours » : d ou la
     minuscule initiale du second et l article du premier. */
  'Une modification de cette fiche': 'An edit to this record',
  'Une fiche de fournisseur': 'A supplier record',

  /* ── LA LONGUE TRAINE (voir banc-langue-residuel) ───────────────────────── */
  'Téléphone': 'Phone',
  'Enregistré.': 'Saved.',

  /* ── CE QUE LE BANC RESIDUEL A TROUVE ──────────────────────────────────── */
  'Actif': 'Active',
  'Inactif': 'Inactive',

  /* ── LES MOTS SEULS (2026-09-13) — les sections de la fiche. */
  'Identification': 'Identification',
  'Adresse': 'Address',
  'Approvisionnement': 'Supply',
  'Statut': 'Status',

  /* ── LES FRAGMENTS EN MINUSCULES (2026-09-13) ───────────────────────────── */
  'ouverte par': 'open by',
  'Fiche du fournisseur': 'Supplier sheet',
  'Sans nom': 'Untitled',
  'Courriel': 'Email',
  'Ville': 'City',
  'Délai': 'Lead time',
  'Pour enregistrer': 'To save',
  'Prêt à enregistrer': 'Ready to save',
  /* (8.33.0) L’import de produits depuis le site d’un fournisseur. */
  "Adresse du site invalide (exemple : https://grossiste.ca).": "Invalid site address (example: https://wholesaler.ca).",
  "Choisissez ce que vend ce fournisseur.": "Choose what this supplier sells.",
  "L’adresse de recherche doit être une adresse complète contenant {q}.": "The search address must be a full address containing {q}.",
  "Import de produits": "Product import",
  "Site du catalogue": "Catalogue site",
  "Ce que vend ce fournisseur": "What this supplier sells",
  "Choisir…": "Choose…",
  "Prix de vente proposé": "Suggested selling price",
  "Coût sous 5 $ : ×10 · de 5 à 20 $ : ×4 · 20 $ et plus : ×2,2 (jamais moins de 120 % de profit)": "Cost under $5: ×10 · $5 to $20: ×4 · $20 and up: ×2.2 (never less than 120% profit)",
  "Adresse de recherche (facultative)": "Search address (optional)",
  "Vérifier le site": "Check the site",
  "Adresse du site utilisée pour la recherche de produits. {q} : nom recherché.": "Address of the site used for product search. {q}: name searched.",
  "Import": "Import",
  "famille à choisir": "family to choose",
  "Boutique reconnue. Fiches complètes disponibles.": "Store recognized. Full records available.",
    "Site accessible. Certaines informations seront à compléter.": "Site accessible. Some information will need to be completed.",
  "Saisissez d’abord l’adresse du site.": "Enter the site address first.",
  "Mise à jour de l’application requise.": "Application update required.",
  "Lecture du site…": "Reading the site…",
  "Site injoignable ou adresse invalide.": "Site unreachable or invalid address.",
  "Accès direct refusé. Recherche plus lente.": "Direct access refused. Slower search.",
  "Choisissez ce que vend ce fournisseur (vêtements, accessoires…) : les catégories proposées à l’import en dépendent.": "Choose what this supplier sells (clothing, accessories…): the categories offered at import depend on it.",
  "un autre utilisateur": "another user",
};
