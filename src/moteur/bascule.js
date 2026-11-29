'use strict';
/* LES OPÉRATIONS BASCULÉES : exécutées par le moteur natif DANS l'application (les autres, même migrées, passent encore
   par la page). On n'ajoute ici qu'une opération : prouvée au banc de parité, et dont toutes les dépendances sont
   natives (pas de lecture du magasin tant que son chargement n'est pas porté). L'interrupteur de retour du poste
   (« moteurRetour ») l'emporte sur cette liste. */
module.exports = new Set([
  // étape 0 — pilote
  'config:boutique:maint', 'config:boutique:maintEcrire',
  // étape 1 — produit (ne parlent qu'au serveur)
  'produit:nip', 'produit:nipExige', 'produit:couts',
]);
